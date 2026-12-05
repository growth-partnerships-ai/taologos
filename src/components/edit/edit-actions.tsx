"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useLayer } from "@/components/edit/use-layer";
import { useContainedScroll } from "@/components/edit/use-contained-scroll";
import { applyUndo, planUndo } from "@/lib/content/undo";

export type ConfirmOptions = {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Visual treatment for destructive actions */
  danger?: boolean;
};

export type RemoveWithUndoOptions = {
  title: string;
  description: string;
  confirmLabel?: string;
  toastMessage: string;
  apply: () => void;
  /** UI follow-up after the removed content is put back (e.g. reselect it). */
  afterUndo?: () => void;
};

/** Lets undo restore only what a removal changed, on top of later edits. */
export type ContentAccess = {
  get: () => unknown;
  update: (fn: (current: unknown) => unknown) => void;
};

export type NoticeTone = "success" | "error" | "info";

type EditActionsValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  removeWithUndo: (options: RemoveWithUndoOptions) => Promise<boolean>;
  showUndoToast: (message: string, onUndo: () => void) => void;
  notify: (message: string, tone?: NoticeTone) => void;
  registerContentAccess: (access: ContentAccess | null) => void;
};

const EditActionsContext = createContext<EditActionsValue | null>(null);

const UNDO_MS = 10_000;

export function useEditActions() {
  const value = useContext(EditActionsContext);
  if (!value) {
    throw new Error("useEditActions must be used inside EditActionsProvider");
  }
  return value;
}

type ConfirmState = ConfirmOptions & {
  resolve: (value: boolean) => void;
};

type ToastState = {
  id: number;
  message: string;
  onUndo: () => void;
  remainingMs: number;
};

type NoticeState = { id: number; message: string; tone: NoticeTone };

const NOTICE_MS = 4_000;

export function EditActionsProvider({ children }: { children: ReactNode }) {
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastTickRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const contentAccessRef = useRef<ContentAccess | null>(null);

  const registerContentAccess = useCallback((access: ContentAccess | null) => {
    contentAccessRef.current = access;
  }, []);

  const dismissNotice = useCallback(() => {
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = null;
    setNotice(null);
  }, []);

  const notify = useCallback(
    (message: string, tone: NoticeTone = "info") => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
      const id = ++toastIdRef.current;
      setNotice({ id, message, tone });
      if (tone !== "error") {
        noticeTimerRef.current = window.setTimeout(() => {
          setNotice((current) => (current?.id === id ? null : current));
        }, NOTICE_MS);
      }
    },
    [],
  );

  const clearToastTimers = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (toastTickRef.current) {
      window.clearInterval(toastTickRef.current);
      toastTickRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearToastTimers();
    setToast(null);
  }, [clearToastTimers]);

  const showUndoToast = useCallback(
    (message: string, onUndo: () => void) => {
      clearToastTimers();
      const id = ++toastIdRef.current;
      setToast({ id, message, onUndo, remainingMs: UNDO_MS });

      const started = Date.now();
      toastTickRef.current = window.setInterval(() => {
        const remaining = Math.max(0, UNDO_MS - (Date.now() - started));
        setToast((current) =>
          current && current.id === id
            ? { ...current, remainingMs: remaining }
            : current,
        );
      }, 200);

      toastTimerRef.current = window.setTimeout(() => {
        dismissToast();
      }, UNDO_MS);
    },
    [clearToastTimers, dismissToast],
  );

  useEffect(
    () => () => {
      clearToastTimers();
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    },
    [clearToastTimers],
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ ...options, resolve });
    });
  }, []);

  const removeWithUndo = useCallback(
    async (options: RemoveWithUndoOptions) => {
      const ok = await confirm({
        title: options.title,
        description: options.description,
        confirmLabel: options.confirmLabel || "Remove",
        cancelLabel: "Keep it",
        danger: true,
      });
      if (!ok) return false;
      const access = contentAccessRef.current;
      const before = access?.get();
      flushSync(() => options.apply());
      const after = access?.get();
      const plan = access ? planUndo(before, after) : [];
      showUndoToast(options.toastMessage, () => {
        access?.update((current) => applyUndo(plan, current));
        options.afterUndo?.();
      });
      return true;
    },
    [confirm, showUndoToast],
  );

  const value = useMemo(
    () => ({ confirm, removeWithUndo, showUndoToast, notify, registerContentAccess }),
    [confirm, removeWithUndo, showUndoToast, notify, registerContentAccess],
  );

  return (
    <EditActionsContext.Provider value={value}>
      {children}

      {confirmState ? (
        <ConfirmDialog
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel || "Confirm"}
          cancelLabel={confirmState.cancelLabel || "Cancel"}
          danger={confirmState.danger}
          onConfirm={() => {
            confirmState.resolve(true);
            setConfirmState(null);
          }}
          onCancel={() => {
            confirmState.resolve(false);
            setConfirmState(null);
          }}
        />
      ) : null}

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex flex-col items-center gap-2 px-4 md:[body[data-edit-panel-open]_&]:right-[400px]">
      {notice ? (
        <div
          key={notice.id}
          data-edit-notice={notice.tone}
          className={`pointer-events-auto flex w-full max-w-lg items-center gap-3 border px-4 py-3 shadow-xl ${
            notice.tone === "error"
              ? "border-danger-base/60 bg-danger-surface text-danger-strong"
              : notice.tone === "success"
                ? "border-success-base/50 bg-surface text-cream"
                : "border-line bg-surface text-cream"
          }`}
          role={notice.tone === "error" ? "alert" : "status"}
          aria-live={notice.tone === "error" ? "assertive" : "polite"}
        >
          <span
            aria-hidden="true"
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              notice.tone === "error"
                ? "bg-danger-base/80 text-white"
                : notice.tone === "success"
                  ? "bg-success-base/80 text-on-accent"
                  : "bg-accent/80 text-on-accent"
            }`}
          >
            {notice.tone === "error" ? "!" : notice.tone === "success" ? "✓" : "i"}
          </span>
          <p className="min-w-0 flex-1 text-sm">{notice.message}</p>
          <button
            type="button"
            className="edit-btn shrink-0 rounded-sm border border-line px-2 py-1.5 text-xs text-muted"
            aria-label="Dismiss"
            onClick={dismissNotice}
          >
            ✕
          </button>
        </div>
      ) : null}
      {toast ? (
          <div
            className="pointer-events-auto flex w-full max-w-lg items-center gap-3 border border-line bg-surface px-4 py-3 shadow-xl"
            role="status"
            aria-live="polite"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm text-cream">{toast.message}</p>
              <p className="mt-0.5 text-[11px] text-muted">
                Undo available for {Math.ceil(toast.remainingMs / 1000)}s
              </p>
            </div>
            <button
              type="button"
              className="edit-btn shrink-0 rounded-sm bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent"
              onClick={() => {
                toast.onUndo();
                dismissToast();
              }}
            >
              Undo
            </button>
            <button
              type="button"
              className="edit-btn shrink-0 rounded-sm border border-line px-2 py-1.5 text-xs text-muted"
              aria-label="Dismiss"
              onClick={dismissToast}
            >
              ✕
            </button>
          </div>
      ) : null}
      </div>
    </EditActionsContext.Provider>
  );
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useContainedScroll(overlayRef);
  useLayer({ active: true, onEscape: onCancel, container: dialogRef, initialFocus: cancelRef, trap: true });

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-scrim px-4"
      role="presentation"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md border border-line bg-surface p-6 shadow-xl outline-none"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="edit-confirm-title"
        aria-describedby="edit-confirm-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="edit-confirm-title"
          className="font-[family-name:var(--font-display)] text-2xl text-cream"
        >
          {title}
        </h2>
        <p id="edit-confirm-desc" className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">
          {description}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            className={`edit-btn rounded-sm px-4 py-2 text-sm font-semibold ${
              danger
                ? "border border-danger-base/50 bg-danger-base/15 text-danger-strong hover:bg-danger-base/25"
                : "bg-accent text-on-accent"
            }`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
          <button
            ref={cancelRef}
            type="button"
            className="edit-btn rounded-sm border border-line px-4 py-2 text-sm text-cream"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Compact remove control used across list editors */
export function RemoveButton({
  title,
  description,
  toastMessage,
  confirmLabel = "Remove",
  onRemove,
  afterUndo,
  children = "Remove",
  className = "edit-btn edit-btn-danger text-xs text-danger",
  ariaLabel,
}: {
  title: string;
  description: string;
  toastMessage: string;
  confirmLabel?: string;
  onRemove: () => void;
  afterUndo?: () => void;
  children?: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const { removeWithUndo } = useEditActions();
  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      onClick={() => {
        void removeWithUndo({
          title,
          description,
          confirmLabel,
          toastMessage,
          apply: onRemove,
          afterUndo,
        });
      }}
    >
      {children}
    </button>
  );
}
