"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Contact } from "@/components/sections/contact";
import { ClientsMarquee } from "@/components/sections/clients-marquee";
import { Gallery } from "@/components/sections/gallery";
import { Hero } from "@/components/sections/hero";
import { ImageText } from "@/components/sections/image-text";
import { MissionVision } from "@/components/sections/mission-vision";
import { Projects, type ProjectsEditorHooks } from "@/components/sections/projects";
import { Recognition } from "@/components/sections/recognition";
import { Services } from "@/components/sections/services";
import { SimpleText } from "@/components/sections/simple-text";
import { SiteFooter } from "@/components/sections/footer";
import { Stats } from "@/components/sections/stats";
import { Team } from "@/components/sections/team";
import { Testimonials } from "@/components/sections/testimonials";
import { Values } from "@/components/sections/values";
import { WhoWeAre } from "@/components/sections/who-we-are";
import { SiteHeader } from "@/components/site-header";
import {
  EditActionsProvider,
  useEditActions,
  RemoveButton,
} from "@/components/edit/edit-actions";
import { ConflictDialog } from "@/components/edit/conflict-dialog";
import { EditDesktopWarning } from "@/components/edit/desktop-warning";
import { EditSidePanel } from "@/components/edit/side-panel";
import { SectionInserter } from "@/components/edit/section-inserter";
import {
  CompactSectionBar,
  EmptySectionCard,
  SectionToolbar,
  emptySectionMessage,
  type DragHandleProps,
} from "@/components/edit/section-frame";
import { SectionFields } from "@/components/edit/section-fields";
import type {
  ProjectsFocusTarget,
  ProjectsSelection,
} from "@/components/edit/projects-editor";
import { UnsavedChangesDialog } from "@/components/edit/unsaved-dialog";
import { UsersPanel } from "@/components/edit/users-panel";
import { normalizeSiteProjectOrder } from "@/lib/content/projects";
import { createSectionDefaults } from "@/lib/content/section-defaults";
import { SECTION_TEMPLATES, sectionName, type SectionType } from "@/lib/content/sections";
import type { PageSection, SiteContent } from "@/lib/content/types";
import { clearDraft, readDraft, writeDraft, type EditDraft } from "@/lib/edit-draft";

type EditUser = {
  email: string;
  role: string;
  mustChangePassword: boolean;
};

let projectFocusNonce = 0;

const SAVE_MESSAGES = {
  offline: "Couldn't save. Check your internet connection and try again.",
  signedOut:
    "You've been signed out. Sign in again, then click Save. Your changes are kept in this browser.",
  generic: "Couldn't save. Please try again.",
};

type SaveResult = { status: "ok" } | { status: "conflict" } | { status: "error"; message: string };

type Conflict = { updatedAt: string | null; updatedBy: string | null };

/** Scrolls an element so its top sits just under the editor's top bar, once layout settles. */
function scrollUnderTopBar(elementId: string, behavior: ScrollBehavior = "smooth") {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const el = document.getElementById(elementId);
      if (!el) return;
      const bar = document.querySelector("[data-edit-topbar]");
      const offset = (bar?.getBoundingClientRect().bottom ?? 0) + 12;
      window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - offset, behavior });
    }),
  );
}

function sectionElementId(key: string) {
  return `edit-section-${key}`;
}

function SortableSection({
  id,
  children,
}: {
  id: string;
  children: (handle: DragHandleProps, isDragging: boolean) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id });
  const handle = { ...attributes, ...listeners, ref: setActivatorNodeRef } as DragHandleProps;
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}>
      {children(handle, isDragging)}
    </div>
  );
}

function formatDraftTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "earlier";
  return date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

type Selection =
  | { kind: "section"; key: string }
  | { kind: "header" }
  | { kind: "footer" }
  | null;

export function EditWorkspace({
  user,
  onSignOut,
}: {
  user: EditUser;
  onSignOut: () => void;
}) {
  return (
    <EditActionsProvider>
      <EditWorkspaceInner user={user} onSignOut={onSignOut} />
    </EditActionsProvider>
  );
}

function EditWorkspaceInner({
  user,
  onSignOut,
}: {
  user: EditUser;
  onSignOut: () => void;
}) {
  const { removeWithUndo, confirm, notify, registerContentAccess } = useEditActions();
  const [content, setContent] = useState<SiteContent | null>(null);
  const [savedJson, setSavedJson] = useState("");
  const [version, setVersion] = useState<string | null>(null);
  const [saveError, setSaveError] = useState("");
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [conflictBusy, setConflictBusy] = useState(false);
  const [draftOffer, setDraftOffer] = useState<EditDraft | null>(null);
  const [unsavedSaving, setUnsavedSaving] = useState(false);
  const [unsavedError, setUnsavedError] = useState("");
  const [selection, setSelection] = useState<Selection>(null);
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const [reorderKey, setReorderKey] = useState<string | null>(null);
  const [dragActiveKey, setDragActiveKey] = useState<string | null>(null);
  const reorderPointerY = useRef<number | null>(null);
  const reorderListRef = useRef<HTMLDivElement>(null);
  const dragStartedRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [unsavedOpen, setUnsavedOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [usersOpen, setUsersOpen] = useState(false);
  const [projectTarget, setProjectTarget] = useState<ProjectsFocusTarget | null>(null);
  const [projectSelection, setProjectSelection] = useState<ProjectsSelection>({
    projectId: null,
    groupId: null,
  });

  const focusProjects = useCallback(
    (sectionKey: string, focus: { projectId: string | null; groupId: string | null }) => {
      setSelection({ kind: "section", key: sectionKey });
      projectFocusNonce += 1;
      setProjectTarget({ ...focus, nonce: projectFocusNonce });
      if (focus.groupId) scrollUnderTopBar(`project-group-${focus.groupId}`);
    },
    [],
  );

  const dirty = useMemo(
    () => (content ? JSON.stringify(content) !== savedJson : false),
    [content, savedJson],
  );

  const contentRef = useRef(content);
  useLayoutEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    registerContentAccess({
      get: () => contentRef.current,
      update: (fn) =>
        setContent((current) =>
          current ? normalizeSiteProjectOrder(fn(current) as SiteContent) : current,
        ),
    });
    return () => registerContentAccess(null);
  }, [registerContentAccess]);

  useLayoutEffect(() => {
    const list = reorderListRef.current;
    if (!reorderKey || !list) return;
    const bar = list.querySelector(`[data-section-bar="${reorderKey}"]`);
    if (!bar) return;
    const pointerY = reorderPointerY.current;
    reorderPointerY.current = null;
    if (pointerY === null) {
      bar.scrollIntoView({ block: "center", behavior: "instant" });
      // Start the keyboard drag only now, so it measures the short bars rather than the full sections.
      const handle = bar.querySelector<HTMLButtonElement>("button.drag-handle");
      handle?.focus({ preventScroll: true });
      handle?.dispatchEvent(
        new KeyboardEvent("keydown", { key: " ", code: "Space", bubbles: true, cancelable: true }),
      );
      return;
    }
    // Keep the pressed bar under the pointer; pad the short list when the page can't scroll far enough.
    const centerOffset = () => {
      const rect = bar.getBoundingClientRect();
      return rect.top + rect.height / 2 - pointerY;
    };
    window.scrollBy({ top: centerOffset(), behavior: "instant" });
    const remaining = centerOffset();
    if (remaining < -1) {
      list.style.paddingTop = `${-remaining}px`;
    } else if (remaining > 1) {
      list.style.paddingBottom = `${remaining + window.innerHeight}px`;
      window.scrollBy({ top: centerOffset(), behavior: "instant" });
    }
  }, [reorderKey]);

  const sectionSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/edit/content", { cache: "no-store" });
      const data = (await res.json()) as {
        content?: SiteContent;
        version?: Conflict;
        error?: string;
      };
      if (data.content) {
        const json = JSON.stringify(data.content);
        setContent(data.content);
        setSavedJson(json);
        setVersion(data.version?.updatedAt ?? null);
        setSaveError("");
        const draft = readDraft(user.email);
        if (draft && JSON.stringify(draft.content) !== json) setDraftOffer(draft);
        else if (draft) clearDraft(user.email);
      } else {
        setLoadError(true);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user.email]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (loading || !content || draftOffer) return;
    const timer = window.setTimeout(() => {
      if (dirty) {
        writeDraft(user.email, {
          content,
          savedAt: new Date().toISOString(),
          baseUpdatedAt: version,
        });
      } else {
        clearDraft(user.email);
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [content, dirty, version, loading, draftOffer, user.email]);

  async function discardChanges() {
    if (!savedJson) return;
    const ok = await confirm({
      title: "Discard all unsaved changes?",
      description: "Everything since your last save will be removed.",
      confirmLabel: "Discard changes",
      cancelLabel: "Keep editing",
      danger: true,
    });
    if (!ok) return;
    const restored = JSON.parse(savedJson) as SiteContent;
    setContent(restored);
    setSaveError("");
    clearDraft(user.email);
    setProjectTarget(null);
    setSelection((current) =>
      current?.kind === "section" &&
      !restored.sections.some((s) => s.key === current.key)
        ? null
        : current,
    );
    notify("Changes discarded.", "info");
  }

  async function saveAll(force = false): Promise<SaveResult> {
    if (!content) return { status: "error", message: SAVE_MESSAGES.generic };
    setSaving(true);
    const fail = (message: string): SaveResult => {
      setSaveError(message);
      notify(message, "error");
      return { status: "error", message };
    };
    try {
      const res = await fetch("/api/edit/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, baseUpdatedAt: version, force }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        updatedAt?: string | null;
        updatedBy?: string | null;
      };
      if (res.status === 409 && data.error === "conflict") {
        setConflict({ updatedAt: data.updatedAt ?? null, updatedBy: data.updatedBy ?? null });
        return { status: "conflict" };
      }
      if (res.status === 401) return fail(SAVE_MESSAGES.signedOut);
      if (!res.ok) {
        console.warn("Save failed:", res.status, data.error);
        return fail(SAVE_MESSAGES.generic);
      }
      setSavedJson(JSON.stringify(content));
      setVersion(data.updatedAt ?? null);
      setSaveError("");
      notify("Saved: the live site is updated.", "success");
      return { status: "ok" };
    } catch {
      return fail(SAVE_MESSAGES.offline);
    } finally {
      setSaving(false);
    }
  }

  function runPendingAction() {
    setUnsavedOpen(false);
    setUnsavedError("");
    const action = pendingAction;
    setPendingAction(null);
    action?.();
  }

  async function saveFromUnsavedDialog() {
    setUnsavedSaving(true);
    setUnsavedError("");
    const result = await saveAll();
    setUnsavedSaving(false);
    if (result.status === "ok") runPendingAction();
    else if (result.status === "error") setUnsavedError(result.message);
  }

  async function loadTheirVersion() {
    setConflict(null);
    clearDraft(user.email);
    setDraftOffer(null);
    setSelection(null);
    setProjectTarget(null);
    await load();
    notify("Loaded the latest saved version.", "info");
    if (unsavedOpen) runPendingAction();
  }

  async function saveMineAnyway() {
    setConflictBusy(true);
    const result = await saveAll(true);
    setConflictBusy(false);
    setConflict(null);
    if (unsavedOpen) {
      if (result.status === "ok") runPendingAction();
      else if (result.status === "error") setUnsavedError(result.message);
    }
  }

  function restoreDraft() {
    if (!draftOffer) return;
    setContent(draftOffer.content);
    setVersion(draftOffer.baseUpdatedAt);
    setDraftOffer(null);
    notify("Your unsaved changes were restored. Click Save all to publish them.", "info");
  }

  function dismissDraft() {
    clearDraft(user.email);
    setDraftOffer(null);
  }

  function requestLeave(action: () => void) {
    if (!dirty) {
      action();
      return;
    }
    setPendingAction(() => action);
    setUnsavedOpen(true);
  }

  function updateSection(next: PageSection) {
    if (!content) return;
    setContent({
      ...content,
      sections: content.sections.map((s) => (s.key === next.key ? next : s)),
    });
  }

  function insertSection(type: SectionType, index: number) {
    if (!content) return;
    const template = SECTION_TEMPLATES.find((t) => t.type === type);
    if (template?.singleton && content.sections.some((s) => s.type === type)) {
      notify(`The page already has a ${template.name} section.`, "error");
      return;
    }
    const created = createSectionDefaults(type);
    const sections = [...content.sections];
    sections.splice(index, 0, created);
    setContent({ ...content, sections });
    setInsertAt(null);
    setSelection({ kind: "section", key: created.key });
    setProjectTarget(null);
    scrollUnderTopBar(sectionElementId(created.key));
  }

  function selectSection(key: string) {
    const changed = !(selection?.kind === "section" && selection.key === key);
    setSelection({ kind: "section", key });
    setProjectTarget(null);
    if (changed) scrollUnderTopBar(sectionElementId(key));
  }

  function moveSection(key: string, direction: -1 | 1) {
    setContent((current) => {
      if (!current) return current;
      const heroes = current.sections.filter((s) => s.type === "hero");
      const rest = current.sections.filter((s) => s.type !== "hero");
      const from = rest.findIndex((s) => s.key === key);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= rest.length) return current;
      return { ...current, sections: [...heroes, ...arrayMove(rest, from, to)] };
    });
    scrollUnderTopBar(sectionElementId(key));
  }

  function startReorder(key: string, clientY: number | null) {
    dragStartedRef.current = false;
    reorderPointerY.current = clientY;
    setInsertAt(null);
    setReorderKey(key);
    if (clientY === null) return;
    const release = () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      if (!dragStartedRef.current) finishReorder(key);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
  }

  function finishReorder(key: string) {
    setReorderKey(null);
    setDragActiveKey(null);
    document.body.classList.remove("is-dragging");
    scrollUnderTopBar(sectionElementId(key), "instant");
  }

  function handleSectionDragStart(event: DragStartEvent) {
    dragStartedRef.current = true;
    const key = String(event.active.id);
    setDragActiveKey(key);
    if (reorderKey !== key) setReorderKey(key);
    document.body.classList.add("is-dragging");
  }

  function handleSectionDragEnd(event: DragEndEvent) {
    const key = String(event.active.id);
    const overKey = event.over ? String(event.over.id) : null;
    if (overKey && overKey !== key) {
      setContent((current) => {
        if (!current) return current;
        const heroes = current.sections.filter((s) => s.type === "hero");
        const rest = current.sections.filter((s) => s.type !== "hero");
        const from = rest.findIndex((s) => s.key === key);
        const to = rest.findIndex((s) => s.key === overKey);
        if (from < 0 || to < 0) return current;
        return { ...current, sections: [...heroes, ...arrayMove(rest, from, to)] };
      });
    }
    finishReorder(key);
  }

  async function deleteSection(section: PageSection) {
    if (!content || section.type === "hero") return;
    const previousSelection = selection;
    const name =
      SECTION_TEMPLATES.find((t) => t.type === section.type)?.name ||
      section.type;

    await removeWithUndo({
      title: "Remove the whole section?",
      description: `This removes the “${name}” section and everything in it. You can undo for a few seconds after.\n\nWant to keep the content? Use Hide instead.`,
      confirmLabel: "Remove section",
      toastMessage: "Section removed.",
      apply: () => {
        setContent((current) =>
          current
            ? {
                ...current,
                sections: current.sections.filter((s) => s.key !== section.key),
              }
            : current,
        );
        setSelection((current) =>
          current?.kind === "section" && current.key === section.key
            ? null
            : current,
        );
      },
      afterUndo:
        previousSelection?.kind === "section" && previousSelection.key === section.key
          ? () => setSelection(previousSelection)
          : undefined,
    });
  }

  const selectedSection =
    content && selection?.kind === "section"
      ? content.sections.find((s) => s.key === selection.key)
      : undefined;

  if (loading || !content) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        {loadError && !loading ? (
          <>
            <p className="text-cream">
              Couldn&apos;t load the editor. Check your internet connection and try again.
            </p>
            <button
              type="button"
              className="edit-btn rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-background"
              onClick={() => void load()}
            >
              Try again
            </button>
          </>
        ) : (
          <p className="text-muted">Loading editor…</p>
        )}
      </main>
    );
  }

  const status = saving
    ? { label: "Saving…", tone: "text-muted", dot: "bg-muted animate-pulse" }
    : saveError
      ? { label: "Couldn't save", tone: "text-red-300", dot: "bg-red-500" }
      : dirty
        ? { label: "Unsaved changes", tone: "text-accent", dot: "bg-accent" }
        : { label: "All changes saved", tone: "text-emerald-300", dot: "" };

  const movableKeys = content.sections.filter((s) => s.type !== "hero").map((s) => s.key);
  const dragActiveSection = dragActiveKey
    ? content.sections.find((s) => s.key === dragActiveKey)
    : undefined;
  const describeSection = (key: string) => {
    const found = content.sections.find((s) => s.key === key);
    return found ? sectionName(found.type) : "section";
  };
  const panelOpen =
    selection?.kind === "section" ||
    selection?.kind === "header" ||
    selection?.kind === "footer";

  const panelTitle =
    selection?.kind === "header"
      ? "Header"
      : selection?.kind === "footer"
        ? "Footer"
        : selectedSection
          ? SECTION_TEMPLATES.find((t) => t.type === selectedSection.type)
              ?.name || selectedSection.type
          : "Edit";

  return (
    <div className="edit-shell min-h-screen bg-background">
      <EditDesktopWarning />
      <header
        data-edit-topbar
        className={`sticky top-0 z-50 border-b border-line bg-background/95 px-4 py-3 backdrop-blur md:px-6 ${
          panelOpen ? "md:pr-[424px]" : ""
        }`}
      >
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Editing website</p>
            <p className="mt-1 text-xs text-muted">
              {user.email} · {user.role}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`mr-1 inline-flex min-w-[9.5rem] items-center justify-end gap-2 text-xs ${status.tone}`}
              role="status"
              aria-live="polite"
              data-testid="save-status"
            >
              {status.dot ? (
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${status.dot}`} />
              ) : (
                <span aria-hidden="true">✓</span>
              )}
              {status.label}
            </span>
            {user.role === "superadmin" ? (
              <button
                type="button"
                className="edit-btn rounded-sm border border-line px-3 py-2 text-xs font-semibold text-cream"
                onClick={() => setUsersOpen(true)}
              >
                Users
              </button>
            ) : null}
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              title="Opens the published website in a new tab. Unsaved changes aren't shown there."
              className="edit-btn rounded-sm border border-line px-3 py-2 text-xs font-semibold text-cream"
            >
              Preview live site
            </a>
            <button
              type="button"
              disabled={saving || !dirty}
              className="edit-btn rounded-sm border border-line px-3 py-2 text-xs font-semibold text-cream disabled:opacity-40"
              onClick={() => void discardChanges()}
            >
              Discard changes
            </button>
            <button
              type="button"
              disabled={saving || !dirty}
              className="edit-btn rounded-sm bg-accent px-3 py-2 text-xs font-semibold text-background disabled:opacity-50"
              onClick={() => void saveAll()}
            >
              {saving ? "Saving…" : "Save all"}
            </button>
            <button
              type="button"
              className="edit-btn rounded-sm border border-line px-3 py-2 text-xs font-semibold text-cream"
              onClick={() =>
                requestLeave(async () => {
                  await fetch("/api/edit/logout", { method: "POST" });
                  onSignOut();
                })
              }
            >
              Sign out
            </button>
          </div>
        </div>
        {draftOffer ? (
          <div
            className="mx-auto mt-3 max-w-[1600px] border border-accent/40 bg-accent/10 px-4 py-3"
            role="region"
            aria-label="Unsaved changes from earlier"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-cream">
                You have changes from {formatDraftTime(draftOffer.savedAt)} that
                weren&apos;t saved. Do you want them back?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="edit-btn rounded-sm bg-accent px-3 py-2 text-xs font-semibold text-background"
                  onClick={restoreDraft}
                >
                  Restore them
                </button>
                <button
                  type="button"
                  className="edit-btn rounded-sm border border-line px-3 py-2 text-xs font-semibold text-cream"
                  onClick={dismissDraft}
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </header>


      <div
        className={`mx-auto max-w-[1600px] ${panelOpen ? "md:pr-[400px]" : ""}`}
      >
        <div
          className={`relative cursor-pointer border border-transparent transition ${
            selection?.kind === "header" ? "ring-2 ring-accent" : ""
          }`}
          onClick={() => setSelection({ kind: "header" })}
        >
          <SiteHeader
            brandName={content.brand.name}
            brandSubtitle={content.brand.subtitle}
            logo={content.brand.logo}
            nav={content.nav}
            a11y={content.a11y}
            embedded
          />
        </div>

        <main>
          <DndContext
            sensors={sectionSensors}
            collisionDetection={closestCenter}
            measuring={{
              droppable: { strategy: MeasuringStrategy.Always },
              draggable: { measure: (node) => node.getBoundingClientRect() },
            }}
            autoScroll={{ threshold: { x: 0, y: 0.12 }, acceleration: 4 }}
            onDragStart={handleSectionDragStart}
            onDragEnd={handleSectionDragEnd}
            onDragCancel={(event) => finishReorder(String(event.active.id))}
            accessibility={{
              announcements: {
                onDragStart: ({ active }) => `Picked up the ${describeSection(String(active.id))} section.`,
                onDragOver: ({ active, over }) =>
                  over ? `${describeSection(String(active.id))} is over ${describeSection(String(over.id))}.` : "",
                onDragEnd: ({ active, over }) =>
                  over
                    ? `Dropped the ${describeSection(String(active.id))} section.`
                    : `${describeSection(String(active.id))} was not moved.`,
                onDragCancel: ({ active }) => `Cancelled. ${describeSection(String(active.id))} was not moved.`,
              },
            }}
          >
            <SortableContext items={movableKeys} strategy={verticalListSortingStrategy}>
              <div
                ref={reorderListRef}
                key={reorderKey ? "reorder" : "page"}
                className={reorderKey ? "py-3" : ""}
              >
                {content.sections.map((section, index) => {
                  const renderBody = (handle?: DragHandleProps, isDragging = false) =>
                    reorderKey ? (
                      <div data-section-bar={section.key}>
                        <CompactSectionBar
                          section={section}
                          handle={handle}
                          placeholder={isDragging}
                          pinned={section.type === "hero"}
                        />
                      </div>
                    ) : (
                      <>
                        <div
                          id={sectionElementId(section.key)}
                          className={`relative cursor-pointer ${
                            selection?.kind === "section" && selection.key === section.key
                              ? "ring-2 ring-accent"
                              : "hover:ring-1 hover:ring-accent/50"
                          }`}
                          onClick={() => selectSection(section.key)}
                        >
                          <SectionToolbar
                            section={section}
                            handle={handle}
                            onToggleEnabled={() => updateSection({ ...section, enabled: !section.enabled })}
                            onDelete={section.type === "hero" ? undefined : () => void deleteSection(section)}
                          />
                          <div
                            className={`${section.type === "projects" ? "" : "pointer-events-none"} ${
                              section.enabled ? "" : "opacity-40 saturate-50"
                            }`}
                          >
                            {renderPreview(
                              section,
                              content,
                              section.type === "projects"
                                ? {
                                    selectedProjectId:
                                      selection?.kind === "section" && selection.key === section.key
                                        ? projectSelection.projectId
                                        : null,
                                    activeGroupId:
                                      selection?.kind === "section" && selection.key === section.key
                                        ? projectSelection.groupId
                                        : null,
                                    onSelectProject: (id) =>
                                      focusProjects(section.key, { projectId: id, groupId: null }),
                                    onSelectGroup: (id) =>
                                      focusProjects(section.key, { projectId: null, groupId: id }),
                                  }
                                : undefined,
                            )}
                          </div>
                        </div>
                        <SectionInserter
                          active={insertAt === index + 1}
                          positionLabel={
                            index === content.sections.length - 1
                              ? "at the end of the page"
                              : `after ${sectionName(section.type)}`
                          }
                          sections={content.sections}
                          onToggle={() => setInsertAt((value) => (value === index + 1 ? null : index + 1))}
                          onClose={() => setInsertAt(null)}
                          onPick={(type) => insertSection(type, index + 1)}
                        />
                      </>
                    );
                  if (section.type === "hero") return <div key={section.key}>{renderBody()}</div>;
                  return (
                    <SortableSection key={section.key} id={section.key}>
                      {(handle, isDragging) =>
                        renderBody(
                          {
                            ...handle,
                            onPointerDown: (event) => {
                              if (event.button === 0) startReorder(section.key, event.clientY);
                              handle.onPointerDown?.(event);
                            },
                            onKeyDown: (event) => {
                              if (!reorderKey && (event.code === "Space" || event.code === "Enter")) {
                                event.preventDefault();
                                startReorder(section.key, null);
                                return;
                              }
                              handle.onKeyDown?.(event);
                            },
                          },
                          isDragging,
                        )
                      }
                    </SortableSection>
                  );
                })}
              </div>
            </SortableContext>
            <DragOverlay dropAnimation={null}>
              {dragActiveSection ? <CompactSectionBar section={dragActiveSection} lifted handle={{}} /> : null}
            </DragOverlay>
          </DndContext>
        </main>

        <div
          className={`relative cursor-pointer ${
            selection?.kind === "footer" ? "ring-2 ring-accent" : ""
          }`}
          onClick={() => setSelection({ kind: "footer" })}
        >
          <SiteFooter
            note={content.footer.note}
            tagline={content.brand.tagline}
          />
        </div>
      </div>

      <EditSidePanel
        open={panelOpen}
        title={panelTitle}
        onClose={() => setSelection(null)}
        footer={
          <button
            type="button"
            disabled={saving || !dirty}
            className="edit-btn w-full rounded-sm bg-accent px-3 py-2 text-sm font-semibold text-background disabled:opacity-50"
            onClick={() => void saveAll()}
          >
            {saving ? "Saving…" : "Save all"}
          </button>
        }
      >
        {selection?.kind === "header" ? (
          <HeaderFields
            content={content}
            onChange={setContent}
          />
        ) : null}
        {selection?.kind === "footer" ? (
          <div className="space-y-3">
            <label className="block text-sm">
              <span className="text-muted">Footer note</span>
              <input
                className="mt-2 w-full border border-line bg-background px-3 py-2 text-sm"
                value={content.footer.note}
                onChange={(e) =>
                  setContent({
                    ...content,
                    footer: { note: e.target.value },
                  })
                }
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Tagline (also used in footer)</span>
              <input
                className="mt-2 w-full border border-line bg-background px-3 py-2 text-sm"
                value={content.brand.tagline}
                onChange={(e) =>
                  setContent({
                    ...content,
                    brand: { ...content.brand, tagline: e.target.value },
                  })
                }
              />
            </label>
          </div>
        ) : null}
        {selectedSection ? (
          <SectionFields
            key={selectedSection.key}
            section={selectedSection}
            content={content}
            onChange={updateSection}
            onChangeContacts={(contacts) =>
              setContent({ ...content, contacts })
            }
            onToggleEnabled={() =>
              updateSection({
                ...selectedSection,
                enabled: !selectedSection.enabled,
              })
            }
            canDelete={selectedSection.type !== "hero"}
            projectTarget={projectTarget}
            onProjectSelectionChange={setProjectSelection}
            order={
              selectedSection.type === "hero"
                ? undefined
                : {
                    index: movableKeys.indexOf(selectedSection.key),
                    total: movableKeys.length,
                    onMove: (direction) => moveSection(selectedSection.key, direction),
                  }
            }
            onDelete={
              selectedSection.type === "hero"
                ? undefined
                : () => {
                    void deleteSection(selectedSection);
                  }
            }
          />
        ) : null}
      </EditSidePanel>

      <UnsavedChangesDialog
        open={unsavedOpen}
        saving={unsavedSaving}
        error={unsavedError}
        onCancel={() => {
          setUnsavedOpen(false);
          setUnsavedError("");
          setPendingAction(null);
        }}
        onDiscard={() => {
          clearDraft(user.email);
          runPendingAction();
        }}
        onSave={() => void saveFromUnsavedDialog()}
      />

      <ConflictDialog
        open={conflict !== null}
        updatedAt={conflict?.updatedAt ?? null}
        updatedBy={conflict?.updatedBy ?? null}
        busy={conflictBusy}
        onLoadTheirs={() => void loadTheirVersion()}
        onSaveMine={() => void saveMineAnyway()}
        onCancel={() => setConflict(null)}
      />

      {usersOpen && user.role === "superadmin" ? (
        <UsersPanel onClose={() => setUsersOpen(false)} />
      ) : null}
    </div>
  );
}

function HeaderFields({
  content,
  onChange,
}: {
  content: SiteContent;
  onChange: (content: SiteContent) => void;
}) {
  return (
    <div className="space-y-3">
      <label className="block text-sm">
        <span className="text-muted">Brand name</span>
        <input
          className="mt-2 w-full border border-line bg-background px-3 py-2 text-sm"
          value={content.brand.name}
          onChange={(e) =>
            onChange({
              ...content,
              brand: { ...content.brand, name: e.target.value },
            })
          }
        />
      </label>
      <label className="block text-sm">
        <span className="text-muted">Subtitle</span>
        <input
          className="mt-2 w-full border border-line bg-background px-3 py-2 text-sm"
          value={content.brand.subtitle}
          onChange={(e) =>
            onChange({
              ...content,
              brand: { ...content.brand, subtitle: e.target.value },
            })
          }
        />
      </label>
      <label className="block text-sm">
        <span className="text-muted">Menu open label</span>
        <input
          className="mt-2 w-full border border-line bg-background px-3 py-2 text-sm"
          value={content.nav.menuOpenLabel}
          onChange={(e) =>
            onChange({
              ...content,
              nav: { ...content.nav, menuOpenLabel: e.target.value },
            })
          }
        />
      </label>
      <label className="block text-sm">
        <span className="text-muted">Menu close label</span>
        <input
          className="mt-2 w-full border border-line bg-background px-3 py-2 text-sm"
          value={content.nav.menuCloseLabel}
          onChange={(e) =>
            onChange({
              ...content,
              nav: { ...content.nav, menuCloseLabel: e.target.value },
            })
          }
        />
      </label>
      <div>
        <div className="mb-2 flex justify-between">
          <p className="text-sm text-muted">Nav links</p>
          <button
            type="button"
            className="edit-btn text-xs text-accent"
            onClick={() =>
              onChange({
                ...content,
                nav: {
                  ...content.nav,
                  links: [
                    ...content.nav.links,
                    {
                      id: `nav-${Date.now()}`,
                      label: "Link",
                      href: "#",
                    },
                  ],
                },
              })
            }
          >
            Add
          </button>
        </div>
        <ul className="space-y-2">
          {content.nav.links.map((link, index) => {
            return (
              <li key={link.id} className="space-y-2 border border-line p-2">
                <input
                  className="w-full border border-line bg-background px-2 py-1 text-sm"
                  value={link.label}
                  onChange={(e) => {
                    const links = content.nav.links.map((row, i) =>
                      i === index ? { ...row, label: e.target.value } : row,
                    );
                    onChange({ ...content, nav: { ...content.nav, links } });
                  }}
                />
                <input
                  className="w-full border border-line bg-background px-2 py-1 text-sm"
                  value={link.href}
                  onChange={(e) => {
                    const links = content.nav.links.map((row, i) =>
                      i === index ? { ...row, href: e.target.value } : row,
                    );
                    onChange({ ...content, nav: { ...content.nav, links } });
                  }}
                />
                <RemoveButton
                  title="Remove this nav link?"
                  description={`This removes “${link.label || "Link"}” from the header menu. You can undo for a few seconds after.`}
                  toastMessage="Nav link removed."
                  onRemove={() =>
                    onChange({
                      ...content,
                      nav: {
                        ...content.nav,
                        links: content.nav.links.filter((_, i) => i !== index),
                      },
                    })
                  }
/>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function renderPreview(
  section: PageSection,
  content: SiteContent,
  projectsEditor?: ProjectsEditorHooks,
) {
  const empty = emptySectionMessage(section);
  if (empty) return <EmptySectionCard section={section} message={empty} />;
  switch (section.type) {
    case "hero":
      return (
        <Hero
          content={section.data}
          tagline={content.brand.tagline}
          brandName={content.brand.name}
          brandSubtitle={content.brand.subtitle}
        />
      );
    case "whoWeAre":
      return <WhoWeAre content={section.data} />;
    case "missionVision":
      return (
        <MissionVision
          mission={{
            title: section.data.missionTitle,
            body: section.data.missionBody,
          }}
          vision={{
            title: section.data.visionTitle,
            body: section.data.visionBody,
          }}
        />
      );
    case "values":
      return <Values content={section.data} />;
    case "services":
      return <Services content={section.data} />;
    case "projects":
      return <Projects content={section.data} editor={projectsEditor} />;
    case "recognition":
      return <Recognition content={section.data} />;
    case "team":
      return <Team content={section.data} />;
    case "contact":
      return <Contact content={section.data} contacts={content.contacts} />;
    case "gallery":
      return <Gallery content={section.data} />;
    case "clientsMarquee":
      return <ClientsMarquee content={section.data} />;
    case "testimonials":
      return <Testimonials content={section.data} />;
    case "stats":
      return <Stats content={section.data} />;
    case "simpleText":
      return <SimpleText content={section.data} />;
    case "imageText":
      return <ImageText content={section.data} />;
    default:
      return null;
  }
}
