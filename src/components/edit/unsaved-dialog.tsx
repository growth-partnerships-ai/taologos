"use client";

import { useRef } from "react";
import { useContainedScroll } from "@/components/edit/use-contained-scroll";
import { useLayer } from "@/components/edit/use-layer";

type Props = {
  open: boolean;
  saving?: boolean;
  error?: string;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
};

export function UnsavedChangesDialog({
  open,
  saving = false,
  error = "",
  onSave,
  onDiscard,
  onCancel,
}: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useContainedScroll(overlayRef, open);
  useLayer({
    active: open,
    onEscape: () => {
      if (!saving) onCancel();
    },
    container: dialogRef,
    initialFocus: cancelRef,
    trap: true,
  });
  if (!open) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-scrim px-4"
      role="presentation"
      onClick={saving ? undefined : onCancel}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md border border-line bg-surface p-6 shadow-xl outline-none"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="unsaved-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="unsaved-title"
          className="font-[family-name:var(--font-display)] text-2xl text-cream"
        >
          Unsaved changes
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          You have edits that haven’t been saved yet. Save to keep them, or
          discard to continue without saving.
        </p>
        {error ? (
          <p
            role="alert"
            className="mt-4 border border-danger-base/50 bg-danger-base/10 px-3 py-2 text-sm text-danger-strong"
          >
            {error}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            className="edit-btn rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:opacity-60"
            onClick={onSave}
          >
            {saving ? "Saving…" : error ? "Try again" : "Save"}
          </button>
          <button
            type="button"
            disabled={saving}
            className="edit-btn edit-btn-danger-solid rounded-sm px-4 py-2 text-sm font-semibold disabled:opacity-60"
            onClick={onDiscard}
          >
            Discard
          </button>
          <button
            ref={cancelRef}
            type="button"
            disabled={saving}
            className="edit-btn rounded-sm border border-line px-4 py-2 text-sm text-muted disabled:opacity-60"
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
