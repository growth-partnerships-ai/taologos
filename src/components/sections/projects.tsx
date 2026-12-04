"use client";

import { useEffect, useState, type KeyboardEvent, type MouseEvent } from "react";
import type { ProjectGroupMeta, ProjectItem, ProjectsData } from "@/lib/content/types";

const KNOWN_GROUP_CLASS: Record<string, string> = {
  apartment: "group-apartment",
  residential: "group-residential",
  interior: "group-interior",
  institutional: "group-institutional",
};

const INITIAL_PER_GROUP = 3;

/** Present only inside /edit: makes categories and cards clickable to edit them. */
export type ProjectsEditorHooks = {
  selectedProjectId: string | null;
  activeGroupId: string | null;
  onSelectProject: (id: string) => void;
  onSelectGroup: (id: string) => void;
};

function editorClickProps(onSelect: (() => void) | undefined, label: string) {
  if (!onSelect) return {};
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onClick: (event: MouseEvent) => {
      event.stopPropagation();
      onSelect();
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      event.stopPropagation();
      onSelect();
    },
  };
}

export function Projects({
  content,
  editor,
}: {
  content: ProjectsData;
  editor?: ProjectsEditorHooks;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean | undefined>>({});
  const [autoExpandedFor, setAutoExpandedFor] = useState<string | null>(null);

  const visibleGroups = content.groups.filter((group) =>
    content.items.some((p) => p.group === group.id),
  );
  const selectedProjectId = editor?.selectedProjectId ?? null;
  const selectedGroup = content.items.find((p) => p.id === selectedProjectId)?.group;

  // Selecting a project in the editor reveals it, but "Show fewer" still works after.
  if (selectedProjectId !== autoExpandedFor) {
    setAutoExpandedFor(selectedProjectId);
    if (selectedGroup) setExpanded((current) => ({ ...current, [selectedGroup]: undefined }));
  }
  const isExpanded = (groupId: string) =>
    expanded[groupId] ?? (selectedGroup === groupId && Boolean(selectedProjectId));

  useEffect(() => {
    if (!selectedProjectId) return;
    document
      .getElementById(`project-card-${selectedProjectId}`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedProjectId]);

  if (!content.items.length) return null;

  return (
    <section id="projects" className="section-pad border-t border-line">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <h2 className="font-[family-name:var(--font-display)] text-4xl tracking-tight text-cream md:text-5xl">
            {content.title}
          </h2>
        </div>

        <div className="mt-16 space-y-20">
          {visibleGroups.map((meta) => (
            <ProjectGroup
              key={meta.id}
              meta={meta}
              items={content.items.filter((p) => p.group === meta.id)}
              content={content}
              expanded={isExpanded(meta.id)}
              onToggle={() => {
                const wasExpanded = isExpanded(meta.id);
                setExpanded((current) => ({ ...current, [meta.id]: !wasExpanded }));
                if (wasExpanded) {
                  document
                    .getElementById(`project-group-${meta.id}`)
                    ?.scrollIntoView({ block: "start" });
                }
              }}
              editor={editor}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function ProjectGroup({
  meta,
  items,
  content,
  expanded,
  onToggle,
  editor,
}: {
  meta: ProjectGroupMeta;
  items: ProjectItem[];
  content: ProjectsData;
  expanded: boolean;
  onToggle: () => void;
  editor?: ProjectsEditorHooks;
}) {
  const groupClass = KNOWN_GROUP_CLASS[meta.id] || "group-apartment";
  const shown = expanded ? items : items.slice(0, INITIAL_PER_GROUP);
  const hiddenCount = items.length - shown.length;
  const groupActive = editor?.activeGroupId === meta.id;

  return (
    <div id={`project-group-${meta.id}`} className={`${groupClass} scroll-mt-24`}>
      <div
        {...editorClickProps(
          editor ? () => editor.onSelectGroup(meta.id) : undefined,
          `Edit category ${meta.label}`,
        )}
        className={`mb-8 flex flex-col gap-2 border-b border-line pb-6 md:flex-row md:items-end md:justify-between ${
          editor
            ? `-mx-3 cursor-pointer px-3 pt-3 outline-offset-2 transition ${
                groupActive
                  ? "ring-2 ring-accent"
                  : "hover:bg-white/[0.03] hover:ring-1 hover:ring-accent/60"
              }`
            : ""
        }`}
      >
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-2xl text-[color:var(--group-accent)] md:text-3xl">
            {meta.label}
          </h3>
          {meta.blurb?.trim() ? (
            <p className="mt-2 max-w-xl text-sm text-muted">{meta.blurb}</p>
          ) : null}
        </div>
        <span className="text-sm text-muted">
          {items.length}{" "}
          {items.length === 1 ? content.projectSingular : content.projectPlural}
        </span>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            content={content}
            editor={editor}
          />
        ))}
      </div>

      {items.length > INITIAL_PER_GROUP ? (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onToggle();
            }}
            aria-expanded={expanded}
            className="cursor-pointer border border-line px-6 py-3 text-sm font-semibold text-cream transition hover:border-accent hover:text-accent"
          >
            {expanded
              ? "Show fewer"
              : `Show ${hiddenCount} more ${
                  hiddenCount === 1 ? content.projectSingular : content.projectPlural
                }`}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ProjectCard({
  project,
  content,
  editor,
}: {
  project: ProjectItem;
  content: ProjectsData;
  editor?: ProjectsEditorHooks;
}) {
  const selected = editor?.selectedProjectId === project.id;
  return (
    <article
      id={`project-card-${project.id}`}
      {...editorClickProps(
        editor ? () => editor.onSelectProject(project.id) : undefined,
        `Edit project ${project.title}`,
      )}
      className={`flex scroll-mt-24 flex-col overflow-hidden border border-line bg-[color:var(--group-tint)] ${
        editor
          ? `cursor-pointer outline-offset-2 transition ${
              selected
                ? "ring-2 ring-accent"
                : "hover:ring-1 hover:ring-accent/60"
            }`
          : ""
      }`}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        {project.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={project.image}
            alt={project.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 hover:scale-105"
          />
        ) : (
          <PhotoComingSoon />
        )}
        <span className="absolute bottom-3 left-3 bg-accent px-2 py-1 font-[family-name:var(--font-display)] text-xs text-background">
          {project.number}
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[color:var(--group-accent)]">
            {project.client}
          </p>
          <h4 className="mt-3 font-[family-name:var(--font-display)] text-xl text-cream md:text-2xl">
            {project.title}
          </h4>
          <dl className="mt-5 space-y-2 text-sm text-muted">
            {project.location ? (
              <div>
                <dt className="inline text-foreground/70">{content.locationLabel}: </dt>
                <dd className="inline">{project.location}</dd>
              </div>
            ) : null}
            {project.typology ? (
              <div>
                <dt className="inline text-foreground/70">{content.typeLabel}: </dt>
                <dd className="inline">{project.typology}</dd>
              </div>
            ) : null}
            {project.scope ? (
              <div>
                <dt className="inline text-foreground/70">{content.scopeLabel}: </dt>
                <dd className="inline">{project.scope}</dd>
              </div>
            ) : null}
          </dl>
        </div>
        {project.testimonial?.quote ? (
          <blockquote className="mt-8 border-l-2 border-[color:var(--group-accent)] pl-4 text-sm italic leading-relaxed text-cream/90">
            “{project.testimonial.quote}”
            {project.testimonial.attribution ? (
              <footer className="mt-2 not-italic text-xs tracking-wide text-muted">
                — {project.testimonial.attribution}
              </footer>
            ) : null}
          </blockquote>
        ) : null}
      </div>
    </article>
  );
}

function PhotoComingSoon() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.025)_0_12px,transparent_12px_24px)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/logo-mark-official.png"
        alt=""
        className="h-14 w-14 opacity-25 grayscale"
      />
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
        Photo coming soon
      </p>
    </div>
  );
}
