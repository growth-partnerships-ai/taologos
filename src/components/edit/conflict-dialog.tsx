"use client";

import { useEffect, useRef } from "react";
import { useContainedScroll } from "@/components/edit/use-contained-scroll";

type Props = {
  open: boolean;
  updatedBy: string | null;
  updatedAt: string | null;
  busy?: boolean;
  onLoadTheirs: () => void;
  onSaveMine: () => void;
  onCancel: () => void;
};

function formatWhen(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export function ConflictDialog({
  open,
  updatedBy,
  updatedAt,
  busy = false,
  onLoadTheirs,
  onSaveMine,
  onCancel,
}: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  useContainedScroll(overlayRef, open);

  useEffect(() => {
    if (!open || busy) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;
  const who = updatedBy ? `Someone else (${updatedBy})` : "Someone else";
  const when = formatWhen(updatedAt);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 px-4"
      role="presentation"
      onClick={busy ? undefined : onCancel}
    >
      <div
        className="w-full max-w-md border border-line bg-surface p-6 shadow-xl"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="conflict-title"
        aria-describedby="conflict-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="conflict-title"
          className="font-[family-name:var(--font-display)] text-2xl text-cream"
        >
          The site was changed by someone else
        </h2>
        <div id="conflict-desc" className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
          <p>
            {who} saved changes after you opened the editor
            {when ? ` (${when})` : ""}.
          </p>
          <p>
            <strong className="text-cream">Load their version</strong> drops your
            unsaved edits and shows what&apos;s live now.{" "}
            <strong className="text-cream">Save mine anyway</strong> replaces their
            changes with yours.
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            className="edit-btn rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-background disabled:opacity-60"
            onClick={onLoadTheirs}
          >
            Load their version
          </button>
          <button
            type="button"
            disabled={busy}
            className="edit-btn edit-btn-danger-solid rounded-sm px-4 py-2 text-sm font-semibold disabled:opacity-60"
            onClick={onSaveMine}
          >
            {busy ? "Saving…" : "Save mine anyway"}
          </button>
          <button
            type="button"
            disabled={busy}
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
