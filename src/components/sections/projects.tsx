"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { orderProjects } from "@/lib/content/projects";
import type { ProjectItem, ProjectsData } from "@/lib/content/types";

const KNOWN_GROUP_CLASS: Record<string, string> = {
  apartment: "group-apartment",
  residential: "group-residential",
  interior: "group-interior",
  institutional: "group-institutional",
};

const INITIAL_VISIBLE = 6;
const ALL_TAB = "__all";

export function Projects({ content }: { content: ProjectsData }) {
  const baseId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeTab, setActiveTab] = useState(ALL_TAB);
  const [expanded, setExpanded] = useState(false);

  const visibleGroups = content.groups.filter((group) =>
    content.items.some((p) => p.group === group.id),
  );
  const ordered = orderProjects(visibleGroups, content.items).filter((p) =>
    visibleGroups.some((g) => g.id === p.group),
  );
  const groupLabel = new Map(visibleGroups.map((g) => [g.id, g.label]));

  const tabs = [
    { id: ALL_TAB, label: "All", count: ordered.length },
    ...visibleGroups.map((g) => ({
      id: g.id,
      label: g.label,
      count: ordered.filter((p) => p.group === g.id).length,
    })),
  ];
  const currentTab = tabs.some((t) => t.id === activeTab) ? activeTab : ALL_TAB;
  const activeGroup = visibleGroups.find((g) => g.id === currentTab);
  const tabItems =
    currentTab === ALL_TAB
      ? ordered
      : ordered.filter((p) => p.group === currentTab);
  const shown = expanded ? tabItems : tabItems.slice(0, INITIAL_VISIBLE);
  const hiddenCount = tabItems.length - shown.length;

  function selectTab(id: string) {
    setActiveTab(id);
    setExpanded(false);
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = -1;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    event.preventDefault();
    selectTab(tabs[next].id);
    tabRefs.current[next]?.focus();
  }

  const panelId = `${baseId}-panel`;

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="section-pad border-t border-line"
    >
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <h2 className="font-[family-name:var(--font-display)] text-4xl tracking-tight text-cream md:text-5xl">
            {content.title}
          </h2>
        </div>

        {tabs.length > 2 ? (
          <div
            role="tablist"
            aria-label="Project categories"
            className="-mx-5 mt-10 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:flex-wrap md:px-0"
          >
            {tabs.map((tab, index) => {
              const selected = tab.id === currentTab;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${index}`}
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectTab(tab.id)}
                  onKeyDown={(e) => onTabKeyDown(e, index)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 py-2 text-sm transition ${
                    selected
                      ? "border-accent bg-accent font-semibold text-background"
                      : "border-line text-cream hover:border-accent hover:text-accent"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`ml-2 text-xs ${selected ? "text-background/75" : "text-muted"}`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${tabs.findIndex((t) => t.id === currentTab)}`}
          className="mt-8"
        >
          {activeGroup?.blurb?.trim() ? (
            <p className="mb-8 max-w-xl text-sm text-muted">{activeGroup.blurb}</p>
          ) : null}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                content={content}
                categoryLabel={
                  currentTab === ALL_TAB
                    ? groupLabel.get(project.group)
                    : undefined
                }
              />
            ))}
          </div>

          {tabItems.length > INITIAL_VISIBLE ? (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  if (expanded) {
                    setExpanded(false);
                    sectionRef.current?.scrollIntoView({ block: "start" });
                  } else {
                    setExpanded(true);
                  }
                }}
                className="cursor-pointer border border-line px-6 py-3 text-sm font-semibold text-cream transition hover:border-accent hover:text-accent"
              >
                {expanded
                  ? "Show fewer"
                  : `Show ${hiddenCount} more ${
                      hiddenCount === 1
                        ? content.projectSingular
                        : content.projectPlural
                    }`}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function ProjectCard({
  project,
  content,
  categoryLabel,
}: {
  project: ProjectItem;
  content: ProjectsData;
  categoryLabel?: string;
}) {
  const groupClass = KNOWN_GROUP_CLASS[project.group] || "group-apartment";
  return (
    <article
      className={`${groupClass} flex flex-col overflow-hidden border border-line bg-[color:var(--group-tint)]`}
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
            {categoryLabel ? (
              <>
                <span className="text-muted">{categoryLabel}</span>
                {project.client ? <span className="text-muted"> · </span> : null}
              </>
            ) : null}
            {project.client}
          </p>
          <h3 className="mt-3 font-[family-name:var(--font-display)] text-xl text-cream md:text-2xl">
            {project.title}
          </h3>
          <dl className="mt-5 space-y-2 text-sm text-muted">
            {project.location ? (
              <div>
                <dt className="inline text-foreground/70">
                  {content.locationLabel}:{" "}
                </dt>
                <dd className="inline">{project.location}</dd>
              </div>
            ) : null}
            {project.typology ? (
              <div>
                <dt className="inline text-foreground/70">
                  {content.typeLabel}:{" "}
                </dt>
                <dd className="inline">{project.typology}</dd>
              </div>
            ) : null}
            {project.scope ? (
              <div>
                <dt className="inline text-foreground/70">
                  {content.scopeLabel}:{" "}
                </dt>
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
