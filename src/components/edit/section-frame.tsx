"use client";

import type { HTMLAttributes, Ref } from "react";
import { sectionName } from "@/lib/content/sections";
import type { PageSection } from "@/lib/content/types";

export type DragHandleProps = HTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
};

/** What the editor shows instead of a section that has nothing to display yet. */
export function emptySectionMessage(section: PageSection): string | null {
  switch (section.type) {
    case "gallery":
      return section.data.images.length ? null : "No images yet, click to add.";
    case "clientsMarquee":
      return section.data.logos.length ? null : "No logos yet, click to add.";
    case "testimonials":
      return section.data.items.length
        ? null
        : "No testimonials yet, click to add.";
    case "team":
      return section.data.members.length
        ? null
        : "No team members yet, click to add.";
    case "recognition":
      return section.data.items.length
        ? null
        : "No certificates yet, click to add.";
    case "stats":
      return section.data.items.length ? null : "No numbers yet, click to add.";
    case "projects":
      return section.data.items.length
        ? null
        : "No projects yet, click to add.";
    default:
      return null;
  }
}

export function sectionSummary(section: PageSection): string {
  const data = section.data as unknown as Record<string, unknown>;
  for (const key of ["title", "headline", "heading", "missionTitle"]) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

export function EmptySectionCard({
  section,
  message,
}: {
  section: PageSection;
  message: string;
}) {
  const title = sectionSummary(section);
  return (
    <div className="section-pad">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-2 border-2 border-dashed border-accent/40 bg-surface/40 px-6 py-10 text-center">
        <p className="eyebrow">{sectionName(section.type)}</p>
        {title ? <p className="text-lg text-cream">{title}</p> : null}
        <p className="text-sm font-semibold text-accent-ink">{message}</p>
        <p className="text-xs text-muted">
          Only you can see this card. The section stays off the live site until
          you add something.
        </p>
      </div>
    </div>
  );
}

function GripIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4">
      <path
        d="M3 4h10M3 8h10M3 12h10"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3.5 w-3.5">
      <path
        d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DragHandle({
  label,
  ...props
}: DragHandleProps & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title="Drag to move this section"
      className="drag-handle edit-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-muted hover:bg-foreground/5 hover:text-cream"
      onClick={(e) => e.stopPropagation()}
      {...props}
    >
      <GripIcon />
    </button>
  );
}

/** Name, hide and delete controls pinned to the top-right corner of a section. */
/** Toolbars sit top-right, but move left while the side panel covers the right of a narrow screen. */
export const TOOLBAR_SIDE =
  "right-3 md:max-xl:[body[data-edit-panel-open]_&]:right-auto md:max-xl:[body[data-edit-panel-open]_&]:left-3";

function EditButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="edit-btn h-8 rounded-sm bg-accent px-3 text-xs font-semibold text-on-accent"
      onClick={onClick}
    >
      Edit
    </button>
  );
}

/** Name tag with an Edit button for the header and footer, which have no other controls. */
export function FrameToolbar({
  name,
  onEdit,
  className,
}: {
  name: string;
  onEdit: () => void;
  className: string;
}) {
  return (
    <div
      className={`absolute z-20 flex items-center gap-1 rounded-sm border border-line bg-background/95 p-1 shadow-lg backdrop-blur ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <span className="px-2 text-xs font-semibold uppercase tracking-wide text-accent-ink">
        {name}
      </span>
      <EditButton label={`Edit the ${name.toLowerCase()}`} onClick={onEdit} />
    </div>
  );
}

export function SectionToolbar({
  section,
  handle,
  onToggleEnabled,
  onDelete,
  onEdit,
}: {
  section: PageSection;
  handle?: DragHandleProps;
  onToggleEnabled: () => void;
  onDelete?: () => void;
  onEdit: () => void;
}) {
  const name = sectionName(section.type);
  return (
    <div
      className={`absolute top-3 z-20 flex items-center gap-1 rounded-sm border border-line bg-background/95 p-1 shadow-lg backdrop-blur ${TOOLBAR_SIDE}`}
      onClick={(e) => e.stopPropagation()}
    >
      {handle ? (
        <DragHandle label={`Drag to move the ${name} section`} {...handle} />
      ) : null}
      <span className="px-2 text-xs font-semibold uppercase tracking-wide text-accent-ink">
        {name}
      </span>
      <EditButton label={`Edit the ${name} section`} onClick={onEdit} />
      {section.enabled ? null : (
        <span className="rounded-sm border border-accent/50 bg-accent/15 px-2 py-1 text-xs font-semibold text-accent-ink">
          Hidden from website
        </span>
      )}
      <button
        type="button"
        className="edit-btn h-8 rounded-sm border border-line px-3 text-xs text-cream"
        onClick={onToggleEnabled}
      >
        {section.enabled ? "Hide" : "Show on website"}
      </button>
      {onDelete ? (
        <>
          <span aria-hidden="true" className="mx-1.5 h-5 w-px bg-line" />
          <button
            type="button"
            className="edit-btn flex h-8 items-center gap-1.5 rounded-sm border border-danger-base/60 px-3 text-xs font-semibold text-danger transition hover:bg-danger-base/15"
            onClick={onDelete}
          >
            <TrashIcon />
            Delete section
          </button>
        </>
      ) : null}
    </div>
  );
}

/** Short stand-in for a section while sections are being dragged. */
export function CompactSectionBar({
  section,
  handle,
  lifted = false,
  placeholder = false,
  pinned = false,
}: {
  section: PageSection;
  handle?: DragHandleProps;
  lifted?: boolean;
  placeholder?: boolean;
  pinned?: boolean;
}) {
  const summary = sectionSummary(section);
  return (
    <div
      className={`mx-4 my-1.5 flex h-14 items-center gap-3 border bg-surface px-3 md:mx-6 ${
        lifted ? "drag-lifted border-accent" : "border-line"
      } ${placeholder ? "opacity-30" : ""} ${section.enabled ? "" : "border-dashed"}`}
    >
      {handle ? (
        <DragHandle
          label={`Drag to move the ${sectionName(section.type)} section`}
          {...handle}
        />
      ) : (
        <span className="h-8 w-8 shrink-0" />
      )}
      <span className="text-xs font-semibold uppercase tracking-wide text-accent-ink">
        {sectionName(section.type)}
      </span>
      {summary ? (
        <span className="min-w-0 truncate text-sm text-cream">{summary}</span>
      ) : null}
      <span className="ml-auto shrink-0 text-xs text-muted">
        {pinned
          ? "Stays at the top"
          : section.enabled
            ? ""
            : "Hidden from website"}
      </span>
    </div>
  );
}
