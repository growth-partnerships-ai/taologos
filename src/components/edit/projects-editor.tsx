"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEditActions } from "@/components/edit/edit-actions";
import { ImageUploadField } from "@/components/edit/image-upload-field";
import { normalizeProjectOrder } from "@/lib/content/projects";
import type {
  PageSection,
  ProjectGroupMeta,
  ProjectItem,
  ProjectsData,
} from "@/lib/content/types";

type ProjectsSection = Extract<PageSection, { type: "projects" }>;

/** A request (from clicking the page preview) to open a project or a category. */
export type ProjectsFocusTarget = {
  projectId: string | null;
  groupId: string | null;
  nonce: number;
};

export type ProjectsSelection = {
  projectId: string | null;
  groupId: string | null;
};

const inputClass =
  "w-full border border-line bg-background px-3 py-2 text-sm text-cream outline-none focus:border-accent";

const CAT = "cat:";
const PROJ = "proj:";
const ZONE = "zone:";

const newId = (prefix: string) => `${prefix}-${Date.now()}`;
const catId = (id: string) => `${CAT}${id}`;
const projId = (id: string) => `${PROJ}${id}`;
const zoneId = (id: string) => `${ZONE}${id}`;
const stripPrefix = (value: string | number) =>
  String(value).slice(String(value).indexOf(":") + 1);

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint ? <p className="mt-1 text-xs text-muted/80">{hint}</p> : null}
    </label>
  );
}

function GripIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4">
      <path
        d="M2.5 4h11M2.5 8h11M2.5 12h11"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-90" : ""}`}
    >
      <path
        d="M6 3.5 10.5 8 6 12.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type Sortable = ReturnType<typeof useSortable>;
type HandleProps = Sortable["attributes"] & NonNullable<Sortable["listeners"]>;

function DragHandle({
  label,
  handleProps,
  setRef,
}: {
  label: string;
  handleProps?: HandleProps;
  setRef?: (el: HTMLElement | null) => void;
}) {
  return (
    <button
      type="button"
      ref={setRef}
      aria-label={label}
      title="Drag to reorder"
      className="drag-handle flex h-8 w-7 shrink-0 items-center justify-center rounded-sm text-muted hover:bg-accent/10 hover:text-accent"
      {...handleProps}
    >
      <GripIcon />
    </button>
  );
}

function Thumb({ src }: { src: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="h-9 w-12 shrink-0 object-cover" />
  ) : (
    <span
      className="flex h-9 w-12 shrink-0 items-center justify-center border border-dashed border-line text-[8px] uppercase leading-tight tracking-wide text-muted"
      title="No photo yet"
    >
      No
      <br />
      photo
    </span>
  );
}

function ProjectRowBody({ project }: { project: ProjectItem }) {
  return (
    <>
      <Thumb src={project.image} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="shrink-0 bg-accent/15 px-1.5 py-0.5 font-[family-name:var(--font-display)] text-[10px] text-accent">
            {project.number}
          </span>
          <span className="truncate text-sm text-cream">
            {project.title || "Untitled project"}
          </span>
        </span>
        {project.client ? (
          <span className="mt-0.5 block truncate text-xs text-muted">
            {project.client}
          </span>
        ) : null}
      </span>
    </>
  );
}

function SortableProjectRow({
  project,
  highlighted,
  onOpen,
}: {
  project: ProjectItem;
  highlighted: boolean;
  onOpen: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: projId(project.id) });

  return (
    <li
      ref={setNodeRef}
      id={`edit-project-row-${project.id}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex items-center gap-1 border bg-background/60 pr-2 transition-colors ${
        isDragging
          ? "border-dashed border-accent/60 opacity-40"
          : highlighted
            ? "border-accent/60"
            : "border-line hover:border-accent/50"
      }`}
    >
      <DragHandle
        label={`Drag to reorder ${project.title || "project"}`}
        handleProps={{ ...attributes, ...listeners } as HandleProps}
        setRef={setActivatorNodeRef}
      />
      <button
        type="button"
        onClick={onOpen}
        className="edit-btn flex min-w-0 flex-1 items-center gap-3 py-2 text-left"
      >
        <ProjectRowBody project={project} />
        <span aria-hidden="true" className="text-muted">
          ›
        </span>
      </button>
    </li>
  );
}

function CategoryHeaderDrop({ groupId, children }: { groupId: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: zoneId(groupId) });
  return (
    <div
      ref={setNodeRef}
      className={`flex items-center gap-1 pr-2 transition-colors ${isOver ? "bg-accent/10" : ""}`}
    >
      {children}
    </div>
  );
}

function SortableCategory({
  group,
  projects,
  collapsed,
  forceCollapsed,
  editing,
  highlightedProjectId,
  onToggle,
  onEdit,
  onOpenProject,
  onAddProject,
  children,
}: {
  group: ProjectGroupMeta;
  projects: ProjectItem[];
  collapsed: boolean;
  forceCollapsed: boolean;
  editing: boolean;
  highlightedProjectId: string | null;
  onToggle: () => void;
  onEdit: () => void;
  onOpenProject: (id: string) => void;
  onAddProject: () => void;
  children?: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: catId(group.id) });
  const showProjects = !collapsed && !forceCollapsed;

  return (
    <li
      ref={setNodeRef}
      id={`edit-category-${group.id}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`scroll-mt-2 border bg-surface ${
        isDragging
          ? "border-dashed border-accent/60 opacity-40"
          : editing
            ? "border-accent/60"
            : "border-line"
      }`}
    >
      <CategoryHeaderDrop groupId={group.id}>
        <DragHandle
          label={`Drag to reorder category ${group.label}`}
          handleProps={{ ...attributes, ...listeners } as HandleProps}
          setRef={setActivatorNodeRef}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={showProjects}
          className="edit-btn flex min-w-0 flex-1 items-center gap-2 py-2.5 text-left"
        >
          <span className="text-muted">
            <ChevronIcon open={showProjects} />
          </span>
          <span className="truncate text-sm font-semibold text-cream">
            {group.label || "Untitled category"}
          </span>
          <span className="shrink-0 text-xs text-muted">{projects.length}</span>
        </button>
        <button
          type="button"
          onClick={onEdit}
          aria-pressed={editing}
          className={`edit-btn shrink-0 rounded-sm border px-2 py-1 text-[11px] ${
            editing ? "border-accent text-accent" : "border-line text-muted"
          }`}
        >
          {editing ? "Done" : "Edit"}
        </button>
      </CategoryHeaderDrop>

      {editing && !forceCollapsed ? (
        <div className="space-y-3 border-t border-line bg-background/40 p-3">{children}</div>
      ) : null}

      {showProjects ? (
        <div className="border-t border-line p-2">
          <SortableContext
            items={projects.map((p) => projId(p.id))}
            strategy={verticalListSortingStrategy}
          >
            {projects.length ? (
              <ul className="space-y-1.5">
                {projects.map((project) => (
                  <SortableProjectRow
                    key={project.id}
                    project={project}
                    highlighted={highlightedProjectId === project.id}
                    onOpen={() => onOpenProject(project.id)}
                  />
                ))}
              </ul>
            ) : (
              <p className="border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
                No projects yet. Add one below or drag a project onto this category.
              </p>
            )}
          </SortableContext>
          <button
            type="button"
            onClick={onAddProject}
            className="edit-btn mt-2 w-full border border-dashed border-line py-2 text-xs text-accent hover:border-accent"
          >
            + Add project
          </button>
        </div>
      ) : null}
    </li>
  );
}

export function ProjectsEditor({
  section,
  onChange,
  target,
  onSelectionChange,
}: {
  section: ProjectsSection;
  onChange: (section: PageSection) => void;
  target?: ProjectsFocusTarget | null;
  onSelectionChange?: (selection: ProjectsSelection) => void;
}) {
  const data = section.data;
  const { removeWithUndo } = useEditActions();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [lastOpenedId, setLastOpenedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    data.groups[0] ? { [data.groups[0].id]: true } : {},
  );
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [handledNonce, setHandledNonce] = useState<number | null>(null);

  if (target && target.nonce !== handledNonce) {
    setHandledNonce(target.nonce);
    if (target.projectId) {
      setSelectedProjectId(target.projectId);
      setLastOpenedId(target.projectId);
    } else if (target.groupId) {
      setSelectedProjectId(null);
      setLastOpenedId(null);
      setExpanded({ [target.groupId]: true });
      setEditingGroupId(target.groupId);
    }
  }
  const [activeId, setActiveId] = useState<string | null>(null);
  const dragSnapshot = useRef<ProjectsData | null>(null);
  const movedRecently = useRef(false);
  const topRef = useRef<HTMLDivElement>(null);

  const selected = data.items.find((p) => p.id === selectedProjectId) || null;

  const selectedId = selected?.id ?? null;
  useEffect(() => {
    onSelectionChange?.({ projectId: selectedId, groupId: editingGroupId });
  }, [selectedId, editingGroupId, onSelectionChange]);

  useEffect(() => {
    if (!target?.groupId || target.projectId) return;
    document
      .getElementById(`edit-category-${target.groupId}`)
      ?.scrollIntoView({ block: "start" });
  }, [target]);

  useEffect(() => {
    if (selectedProjectId) {
      topRef.current?.closest("[data-panel-scroll]")?.scrollTo({ top: 0 });
    } else if (lastOpenedId) {
      document
        .getElementById(`edit-project-row-${lastOpenedId}`)
        ?.scrollIntoView({ block: "center" });
    }
  }, [selectedProjectId, lastOpenedId]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function patch(partial: Partial<ProjectsData>) {
    const next = { ...data, ...partial };
    if (partial.items || partial.groups) {
      Object.assign(next, normalizeProjectOrder(next));
    }
    onChange({ ...section, data: next });
  }

  function patchProject(id: string, partial: Partial<ProjectItem>) {
    patch({
      items: data.items.map((p) => (p.id === id ? { ...p, ...partial } : p)),
    });
  }

  function openProject(id: string) {
    setLastOpenedId(id);
    setSelectedProjectId(id);
  }

  function backToList() {
    if (selected) setExpanded((c) => ({ ...c, [selected.group]: true }));
    setSelectedProjectId(null);
  }

  function addProject(groupId: string) {
    const id = newId("p");
    patch({
      items: [
        ...data.items,
        {
          id,
          number: "",
          title: "New project",
          client: "",
          typology: "",
          location: "",
          scope: "",
          group: groupId,
          image: "",
        },
      ],
    });
    setExpanded((c) => ({ ...c, [groupId]: true }));
    openProject(id);
  }

  function addCategory() {
    const id = newId("cat");
    patch({ groups: [...data.groups, { id, label: "New category", blurb: "" }] });
    setExpanded((c) => ({ ...c, [id]: true }));
    setEditingGroupId(id);
  }

  function moveProjectToGroup(id: string, groupId: string) {
    const project = data.items.find((p) => p.id === id);
    if (!project || project.group === groupId) return;
    patch({
      items: [...data.items.filter((p) => p.id !== id), { ...project, group: groupId }],
    });
  }

  function removeCategory(group: ProjectGroupMeta) {
    const previous = data;
    const inGroup = data.items.filter((p) => p.group === group.id);
    void removeWithUndo({
      title: inGroup.length
        ? "Remove this category and its projects?"
        : "Remove this category?",
      description: inGroup.length
        ? `“${group.label}” and these projects will be removed:\n\n${inGroup
            .map((p) => `• ${p.title}`)
            .join("\n")}\n\nYou can undo for a few seconds after.`
        : `This removes the empty “${group.label}” category. You can undo for a few seconds after.`,
      confirmLabel: inGroup.length ? "Remove category and projects" : "Remove category",
      toastMessage: inGroup.length ? "Category and its projects removed." : "Category removed.",
      apply: () => {
        patch({
          groups: previous.groups.filter((g) => g.id !== group.id),
          items: previous.items.filter((p) => p.group !== group.id),
        });
        setEditingGroupId(null);
      },
      undo: () => onChange({ ...section, data: previous }),
    });
  }

  function removeProject(project: ProjectItem) {
    const previous = data;
    void removeWithUndo({
      title: "Remove this project?",
      description: `“${project.title}” will be removed from the portfolio. You can undo for a few seconds after.`,
      confirmLabel: "Remove project",
      toastMessage: "Project removed.",
      apply: () => {
        patch({ items: previous.items.filter((p) => p.id !== project.id) });
        setSelectedProjectId(null);
        setLastOpenedId(null);
      },
      undo: () => {
        onChange({ ...section, data: previous });
        openProject(project.id);
      },
    });
  }

  function removePhoto(project: ProjectItem) {
    const previousImage = project.image;
    void removeWithUndo({
      title: "Remove this photo?",
      description:
        "The project card will show “Photo coming soon” until you upload a new one. You can undo for a few seconds after.",
      confirmLabel: "Remove photo",
      toastMessage: "Photo removed.",
      apply: () => patchProject(project.id, { image: "" }),
      undo: () => patchProject(project.id, { image: previousImage }),
    });
  }

  function describe(id: string | number) {
    const key = String(id);
    if (key.startsWith(CAT)) {
      return `category ${data.groups.find((g) => g.id === stripPrefix(key))?.label || ""}`;
    }
    if (key.startsWith(ZONE)) {
      return `category ${data.groups.find((g) => g.id === stripPrefix(key))?.label || ""}`;
    }
    const project = data.items.find((p) => p.id === stripPrefix(key));
    return [`project ${project?.number || ""} ${project?.title || ""}`.trim(), project?.client]
      .filter(Boolean)
      .join(", ");
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${describe(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over && over.id !== active.id
        ? `${describe(active.id)} is over ${describe(over.id)}.`
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `Dropped ${describe(active.id)} at ${describe(over.id)}.`
        : `Dropped ${describe(active.id)}.`,
    onDragCancel: ({ active }) => `Cancelled moving ${describe(active.id)}.`,
  };

  const collisionDetection: CollisionDetection = (args) => {
    const draggingCategory = String(args.active.id).startsWith(CAT);
    const droppableContainers = args.droppableContainers.filter((c) =>
      draggingCategory ? String(c.id).startsWith(CAT) : !String(c.id).startsWith(CAT),
    );
    const scoped = { ...args, droppableContainers };
    const hits = pointerWithin(scoped);
    return hits.length ? hits : closestCenter(scoped);
  };

  function onDragStart(event: DragStartEvent) {
    dragSnapshot.current = data;
    setActiveId(String(event.active.id));
    document.body.classList.add("is-dragging");
  }

  function finishDrag() {
    setActiveId(null);
    dragSnapshot.current = null;
    document.body.classList.remove("is-dragging");
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over || !String(active.id).startsWith(PROJ)) return;
    const activeProject = data.items.find((p) => p.id === stripPrefix(active.id));
    if (!activeProject) return;
    const overKey = String(over.id);

    // Category headers are handled on drop only: moving the row while hovering a
    // header reflows the list under the pointer and can bounce it between categories.
    if (!overKey.startsWith(PROJ) || movedRecently.current) return;
    const overProject = data.items.find((p) => p.id === stripPrefix(overKey));
    if (!overProject) return;
    const targetGroup = overProject.group;
    if (targetGroup === activeProject.group) return;
    const translated = active.rect.current.translated;
    const below = translated && translated.top > over.rect.top + over.rect.height / 2;
    const insertAt = data.items.indexOf(overProject) + (below ? 1 : 0);

    const rest = data.items.filter((p) => p.id !== activeProject.id);
    const moved = { ...activeProject, group: targetGroup };
    const index = Math.min(
      insertAt > data.items.indexOf(activeProject) ? insertAt - 1 : insertAt,
      rest.length,
    );
    rest.splice(index, 0, moved);
    movedRecently.current = true;
    requestAnimationFrame(() => {
      movedRecently.current = false;
    });
    patch({ items: rest });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const activeKey = String(active.id);
    const overKey = over ? String(over.id) : null;
    finishDrag();
    if (!overKey || activeKey === overKey) return;

    if (activeKey.startsWith(CAT) && overKey.startsWith(CAT)) {
      const from = data.groups.findIndex((g) => g.id === stripPrefix(activeKey));
      const to = data.groups.findIndex((g) => g.id === stripPrefix(overKey));
      if (from >= 0 && to >= 0) patch({ groups: arrayMove(data.groups, from, to) });
      return;
    }

    if (activeKey.startsWith(PROJ) && overKey.startsWith(ZONE)) {
      const project = data.items.find((p) => p.id === stripPrefix(activeKey));
      const groupId = stripPrefix(overKey);
      if (!project || project.group === groupId) return;
      const rest = data.items.filter((p) => p.id !== project.id);
      const firstInGroup = rest.findIndex((p) => p.group === groupId);
      rest.splice(firstInGroup < 0 ? rest.length : firstInGroup, 0, {
        ...project,
        group: groupId,
      });
      patch({ items: rest });
      return;
    }

    if (activeKey.startsWith(PROJ) && overKey.startsWith(PROJ)) {
      const from = data.items.findIndex((p) => p.id === stripPrefix(activeKey));
      const to = data.items.findIndex((p) => p.id === stripPrefix(overKey));
      if (from < 0 || to < 0) return;
      if (data.items[from].group !== data.items[to].group) return;
      patch({ items: arrayMove(data.items, from, to) });
    }
  }

  function onDragCancel() {
    const snapshot = dragSnapshot.current;
    finishDrag();
    if (snapshot) onChange({ ...section, data: snapshot });
  }

  if (selected) {
    return (
      <ProjectDetail
        topRef={topRef}
        project={selected}
        data={data}
        onBack={backToList}
        onOpen={openProject}
        onPatch={(partial) => patchProject(selected.id, partial)}
        onMoveToGroup={(groupId) => moveProjectToGroup(selected.id, groupId)}
        onRemovePhoto={() => removePhoto(selected)}
        onRemove={() => removeProject(selected)}
      />
    );
  }

  const activeCategory =
    activeId?.startsWith(CAT) && data.groups.find((g) => g.id === stripPrefix(activeId));
  const activeProject =
    activeId?.startsWith(PROJ) && data.items.find((p) => p.id === stripPrefix(activeId));
  const knownGroups = new Set(data.groups.map((g) => g.id));
  const orphans = data.items.filter((p) => !knownGroups.has(p.group));

  return (
    <div className="space-y-5">
      <Field label="Section title">
        <input
          className={inputClass}
          value={data.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </Field>

      <div>
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-cream">Categories &amp; projects</p>
          <button
            type="button"
            onClick={addCategory}
            className="edit-btn rounded-sm border border-line px-2 py-1 text-xs text-accent"
          >
            + Add category
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">
          Drag the <span className="inline-block translate-y-0.5"><GripIcon /></span>{" "}
          handle to reorder categories or projects, including moving a project to another
          category. Click a project to edit it.
        </p>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        accessibility={{ announcements }}
        autoScroll={{ threshold: { x: 0, y: 0.12 }, acceleration: 4 }}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <SortableContext
          items={data.groups.map((g) => catId(g.id))}
          strategy={verticalListSortingStrategy}
        >
          <ul className="space-y-3">
            {data.groups.map((group, index) => {
              const projects = data.items.filter((p) => p.group === group.id);
              return (
                <SortableCategory
                  key={group.id}
                  group={group}
                  projects={projects}
                  collapsed={!expanded[group.id]}
                  forceCollapsed={Boolean(activeCategory)}
                  editing={editingGroupId === group.id}
                  highlightedProjectId={lastOpenedId}
                  onToggle={() =>
                    setExpanded((c) => ({ ...c, [group.id]: !c[group.id] }))
                  }
                  onEdit={() => {
                    setEditingGroupId((current) => (current === group.id ? null : group.id));
                    setExpanded((c) => ({ ...c, [group.id]: true }));
                  }}
                  onOpenProject={openProject}
                  onAddProject={() => addProject(group.id)}
                >
                  <Field label="Category name">
                    <input
                      className={inputClass}
                      value={group.label}
                      autoFocus={group.label === "New category"}
                      onChange={(e) =>
                        patch({
                          groups: data.groups.map((g, i) =>
                            i === index ? { ...g, label: e.target.value } : g,
                          ),
                        })
                      }
                    />
                  </Field>
                  <Field label="Short description (optional)">
                    <textarea
                      className={inputClass}
                      rows={2}
                      value={group.blurb}
                      onChange={(e) =>
                        patch({
                          groups: data.groups.map((g, i) =>
                            i === index ? { ...g, blurb: e.target.value } : g,
                          ),
                        })
                      }
                    />
                  </Field>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => removeCategory(group)}
                      className="edit-btn edit-btn-danger text-xs text-red-300"
                    >
                      Remove category
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingGroupId(null)}
                      className="edit-btn rounded-sm border border-line px-3 py-1 text-xs text-cream"
                    >
                      Done
                    </button>
                  </div>
                </SortableCategory>
              );
            })}
          </ul>
        </SortableContext>

        <DragOverlay>
          {activeProject ? (
            <div className="drag-lifted flex items-center gap-1 border border-accent bg-surface pr-3">
              <span className="flex h-8 w-7 items-center justify-center text-accent">
                <GripIcon />
              </span>
              <span className="flex min-w-0 flex-1 items-center gap-3 py-2">
                <ProjectRowBody project={activeProject} />
              </span>
            </div>
          ) : activeCategory ? (
            <div className="drag-lifted flex items-center gap-2 border border-accent bg-surface py-2.5 pr-3">
              <span className="flex h-8 w-7 items-center justify-center text-accent">
                <GripIcon />
              </span>
              <span className="truncate text-sm font-semibold text-cream">
                {activeCategory.label}
              </span>
              <span className="text-xs text-muted">
                {data.items.filter((p) => p.group === activeCategory.id).length}
              </span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {orphans.length ? (
        <div className="border border-amber-400/40 p-3 text-xs text-amber-200">
          <p className="font-semibold">Not shown on the website (no category):</p>
          <ul className="mt-2 space-y-1">
            {orphans.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => openProject(p.id)}
                  className="edit-btn text-left underline"
                >
                  {p.title || "Untitled project"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ProjectDetail({
  topRef,
  project,
  data,
  onBack,
  onOpen,
  onPatch,
  onMoveToGroup,
  onRemovePhoto,
  onRemove,
}: {
  topRef: React.RefObject<HTMLDivElement | null>;
  project: ProjectItem;
  data: ProjectsData;
  onBack: () => void;
  onOpen: (id: string) => void;
  onPatch: (partial: Partial<ProjectItem>) => void;
  onMoveToGroup: (groupId: string) => void;
  onRemovePhoto: () => void;
  onRemove: () => void;
}) {
  const index = data.items.findIndex((p) => p.id === project.id);
  const previous = index > 0 ? data.items[index - 1] : null;
  const next = index < data.items.length - 1 ? data.items[index + 1] : null;
  const group = data.groups.find((g) => g.id === project.group);

  return (
    <div ref={topRef} className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="edit-btn rounded-sm border border-line px-3 py-1.5 text-xs font-semibold text-cream"
        >
          ← All projects
        </button>
        <span className="text-xs text-muted">
          {index + 1} of {data.items.length}
        </span>
      </div>

      <div className="border-b border-line pb-3">
        <p className="text-[11px] uppercase tracking-[0.16em] text-accent">
          Project {project.number}
          {group ? ` · ${group.label}` : ""}
        </p>
        <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl text-cream">
          {project.title || "Untitled project"}
        </h3>
      </div>

      <Field label="Project name">
        <input
          className={inputClass}
          value={project.title}
          onChange={(e) => onPatch({ title: e.target.value })}
        />
      </Field>
      <Field label="Client">
        <input
          className={inputClass}
          value={project.client}
          onChange={(e) => onPatch({ client: e.target.value })}
        />
      </Field>
      <Field label="Category" hint="Moves the project to the end of the chosen category.">
        <select
          className={inputClass}
          value={group ? project.group : ""}
          onChange={(e) => onMoveToGroup(e.target.value)}
        >
          {group ? null : (
            <option value="" disabled>
              Choose a category
            </option>
          )}
          {data.groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Location">
        <input
          className={inputClass}
          value={project.location}
          onChange={(e) => onPatch({ location: e.target.value })}
        />
      </Field>
      <Field label="Type" hint="For example: G+3, B+G+6, Office renovation">
        <input
          className={inputClass}
          value={project.typology}
          onChange={(e) => onPatch({ typology: e.target.value })}
        />
      </Field>
      <Field label="Scope of work">
        <textarea
          className={inputClass}
          rows={3}
          value={project.scope}
          onChange={(e) => onPatch({ scope: e.target.value })}
        />
      </Field>

      <div>
        <ImageUploadField
          label="Main photo"
          value={project.image}
          onChange={(url) => onPatch({ image: url })}
        />
        {project.image ? (
          <button
            type="button"
            onClick={onRemovePhoto}
            className="edit-btn edit-btn-danger mt-2 text-xs text-red-300"
          >
            Remove photo
          </button>
        ) : (
          <p className="mt-1 text-xs text-muted">
            No photo yet — the website shows “Photo coming soon”.
          </p>
        )}
      </div>

      <Field label="Client quote (optional)">
        <textarea
          className={inputClass}
          rows={3}
          value={project.testimonial?.quote || ""}
          onChange={(e) =>
            onPatch({
              testimonial: {
                quote: e.target.value,
                attribution: project.testimonial?.attribution || "",
              },
            })
          }
        />
      </Field>
      <Field label="Quote attribution" hint="Who said it, e.g. the client or company name">
        <input
          className={inputClass}
          value={project.testimonial?.attribution || ""}
          onChange={(e) =>
            onPatch({
              testimonial: {
                quote: project.testimonial?.quote || "",
                attribution: e.target.value,
              },
            })
          }
        />
      </Field>

      <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
        <button
          type="button"
          disabled={!previous}
          onClick={() => previous && onOpen(previous.id)}
          className="edit-btn rounded-sm border border-line px-3 py-1.5 text-xs text-cream disabled:opacity-40"
        >
          ‹ Previous
        </button>
        <button
          type="button"
          disabled={!next}
          onClick={() => next && onOpen(next.id)}
          className="edit-btn rounded-sm border border-line px-3 py-1.5 text-xs text-cream disabled:opacity-40"
        >
          Next ›
        </button>
      </div>

      <div className="border-t border-line pt-4">
        <button
          type="button"
          onClick={onRemove}
          className="edit-btn-danger-solid w-full rounded-sm px-3 py-2 text-xs font-semibold"
        >
          Remove this project
        </button>
      </div>
    </div>
  );
}
