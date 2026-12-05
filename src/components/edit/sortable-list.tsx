"use client";

import {
  useEffect,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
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
import { RemoveButton } from "@/components/edit/edit-actions";

export type ListSummary = { title: string; subtitle?: string; image?: string };

type HandleProps = HTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
};

type Props<T extends { id: string }> = {
  label: string;
  hint?: string;
  items: T[];
  onChange: (items: T[]) => void;
  /** Singular, lower-case name of one item, e.g. "value" or "team member". */
  itemNoun: string;
  addLabel?: string;
  createItem?: () => T;
  /** Replaces the default add button (e.g. an image upload button). */
  addSlot?: ReactNode;
  summary: (item: T, index: number) => ListSummary;
  renderFields: (
    item: T,
    patch: (partial: Partial<T>) => void,
    index: number,
  ) => ReactNode;
  /** Fields sit directly in the row instead of an expandable panel. */
  inline?: boolean;
  removeCopy: { title: string; description: string; toast: string };
  emptyText?: string;
};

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

function Handle({ label, ...props }: HandleProps & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title="Drag to reorder"
      className="drag-handle edit-btn flex h-8 w-7 shrink-0 items-center justify-center rounded-sm text-muted hover:bg-foreground/5 hover:text-cream"
      {...props}
    >
      <GripIcon />
    </button>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path
        d="M4 6l4 4 4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RowSummary({ summary }: { summary: ListSummary }) {
  return (
    <>
      {summary.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={summary.image}
          alt=""
          className="h-9 w-12 shrink-0 border border-line object-cover"
        />
      ) : null}
      <span className="min-w-0 flex-1">
        {summary.title.trim() ? (
          <span className="block truncate text-sm text-cream">
            {summary.title}
          </span>
        ) : (
          <span className="block truncate text-sm italic text-accent-ink">
            Not filled in yet
          </span>
        )}
        {summary.subtitle?.trim() ? (
          <span className="block truncate text-xs text-muted">
            {summary.subtitle}
          </span>
        ) : null}
      </span>
    </>
  );
}

function SortableRow({
  id,
  children,
}: {
  id: string;
  children: (handle: HandleProps, isDragging: boolean) => ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      data-list-item={id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? "opacity-30" : ""}
    >
      {children(
        {
          ...attributes,
          ...listeners,
          ref: setActivatorNodeRef,
        } as HandleProps,
        isDragging,
      )}
    </li>
  );
}

/** Reorderable list used for every repeated item in the side panel. */
export function SortableList<T extends { id: string }>({
  label,
  hint,
  items,
  onChange,
  itemNoun,
  addLabel,
  createItem,
  addSlot,
  summary,
  renderFields,
  inline = false,
  removeCopy,
  emptyText,
}: Props<T>) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [knownIds, setKnownIds] = useState(() => items.map((i) => i.id));
  const [focusTarget, setFocusTarget] = useState<{
    id: string;
    nonce: number;
  } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [openBeforeDrag, setOpenBeforeDrag] = useState<string | null>(null);

  // Items that appear (added, or put back by Undo) open with the cursor in their first field.
  const ids = items.map((i) => i.id);
  if (ids.join("|") !== knownIds.join("|")) {
    const appeared = ids.filter((id) => !knownIds.includes(id));
    setKnownIds(ids);
    if (appeared.length) {
      const id = appeared[appeared.length - 1];
      if (!inline) setOpenId(id);
      setFocusTarget({ id, nonce: (focusTarget?.nonce ?? 0) + 1 });
    }
  }

  useEffect(() => {
    if (!focusTarget) return;
    const row = document.querySelector(
      `[data-list-item="${window.CSS.escape(focusTarget.id)}"]`,
    );
    if (!row) return;
    row.scrollIntoView({ block: "nearest", behavior: "smooth" });
    row
      .querySelector<HTMLElement>(
        "input:not([type=file]):not([type=checkbox]), textarea, select",
      )
      ?.focus({ preventScroll: true });
  }, [focusTarget]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const patchItem = (id: string) => (partial: Partial<T>) =>
    onChange(
      items.map((row) => (row.id === id ? { ...row, ...partial } : row)),
    );

  const removeItem = (id: string) => () =>
    onChange(items.filter((row) => row.id !== id));

  function onDragStart(event: DragStartEvent) {
    setDragId(String(event.active.id));
    setOpenBeforeDrag(openId);
    setOpenId(null);
    document.body.classList.add("is-dragging");
  }

  function onDragEnd(event: DragEndEvent) {
    document.body.classList.remove("is-dragging");
    setDragId(null);
    setOpenId(openBeforeDrag);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.id === active.id);
    const to = items.findIndex((i) => i.id === over.id);
    if (from < 0 || to < 0) return;
    onChange(arrayMove(items, from, to));
  }

  const dragItem = dragId ? items.find((i) => i.id === dragId) : undefined;

  return (
    <div className="space-y-2">
      <div>
        <p className="text-sm text-muted">{label}</p>
        {hint ? (
          <p className="mt-0.5 text-xs leading-snug text-muted">{hint}</p>
        ) : null}
      </div>
      {items.length === 0 ? (
        <p className="border border-dashed border-line px-3 py-3 text-center text-xs text-muted">
          {emptyText ?? `No ${itemNoun}s yet.`}
        </p>
      ) : null}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          document.body.classList.remove("is-dragging");
          setDragId(null);
          setOpenId(openBeforeDrag);
        }}
        accessibility={{
          announcements: {
            onDragStart: () => `Picked up a ${itemNoun}.`,
            onDragOver: ({ over }) =>
              over
                ? `Moving to position ${ids.indexOf(String(over.id)) + 1} of ${ids.length}.`
                : "",
            onDragEnd: ({ over }) =>
              over
                ? `Dropped at position ${ids.indexOf(String(over.id)) + 1}.`
                : "Not moved.",
            onDragCancel: () => "Cancelled. Not moved.",
          },
        }}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">
            {items.map((item, index) => {
              const info = summary(item, index);
              const open = openId === item.id;
              const name = info.title.trim() || itemNoun;
              return (
                <SortableRow key={item.id} id={item.id}>
                  {(handle) =>
                    inline ? (
                      <div className="flex items-start gap-1.5">
                        <Handle label={`Drag to reorder ${name}`} {...handle} />
                        <div className="min-w-0 flex-1">
                          {renderFields(item, patchItem(item.id), index)}
                        </div>
                        <RemoveButton
                          title={removeCopy.title}
                          description={removeCopy.description}
                          toastMessage={removeCopy.toast}
                          onRemove={removeItem(item.id)}
                          ariaLabel={`Remove ${name}`}
                          className="edit-btn flex h-9 w-8 shrink-0 items-center justify-center rounded-sm text-danger hover:bg-danger-base/10"
                        >
                          ✕
                        </RemoveButton>
                      </div>
                    ) : (
                      <div
                        className={`border bg-background/40 ${open ? "border-accent/60" : "border-line"}`}
                      >
                        <div className="flex items-center gap-1.5 p-1.5">
                          <Handle
                            label={`Drag to reorder ${name}`}
                            {...handle}
                          />
                          <button
                            type="button"
                            className="edit-btn flex min-w-0 flex-1 items-center gap-3 py-1 pr-1 text-left"
                            aria-expanded={open}
                            onClick={() => setOpenId(open ? null : item.id)}
                          >
                            <RowSummary summary={info} />
                            <Chevron open={open} />
                          </button>
                        </div>
                        {open ? (
                          <div className="space-y-3 border-t border-line p-3">
                            {renderFields(item, patchItem(item.id), index)}
                            <div className="flex items-center justify-between pt-1">
                              <RemoveButton
                                title={removeCopy.title}
                                description={removeCopy.description}
                                toastMessage={removeCopy.toast}
                                onRemove={removeItem(item.id)}
                              >
                                Remove {itemNoun}
                              </RemoveButton>
                              <button
                                type="button"
                                className="edit-btn rounded-sm border border-line px-3 py-1.5 text-xs text-cream"
                                onClick={() => setOpenId(null)}
                              >
                                Done
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    )
                  }
                </SortableRow>
              );
            })}
          </ul>
        </SortableContext>
        <DragOverlay dropAnimation={null}>
          {dragItem ? (
            <div className="drag-lifted flex items-center gap-1.5 border border-accent bg-surface p-1.5">
              <Handle label="" />
              <span className="flex min-w-0 flex-1 items-center gap-3 py-1">
                <RowSummary
                  summary={summary(dragItem, items.indexOf(dragItem))}
                />
              </span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      {addSlot ??
        (createItem ? (
          <button
            type="button"
            className="edit-btn w-full rounded-sm border border-dashed border-accent/50 px-3 py-2.5 text-sm font-semibold text-accent-ink transition hover:bg-accent/10"
            onClick={() => onChange([...items, createItem()])}
          >
            {addLabel ?? `+ Add ${itemNoun}`}
          </button>
        ) : null)}
    </div>
  );
}
