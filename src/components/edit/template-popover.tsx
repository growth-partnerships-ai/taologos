"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { SectionSilhouette } from "@/components/edit/section-silhouette";
import { SECTION_TEMPLATES, type SectionType } from "@/lib/content/sections";
import type { PageSection } from "@/lib/content/types";

type Props = {
  /** e.g. "after Services" or "at the end of the page" */
  positionLabel: string;
  sections: PageSection[];
  onPick: (type: SectionType) => void;
  onClose: () => void;
  /** Clicks inside this element (the "+" and the picker) don't close it. */
  boundaryRef: RefObject<HTMLElement | null>;
};

export function TemplatePopover({ positionLabel, sections, onPick, onClose, boundaryRef }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const root = rootRef.current;
    root?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    root?.querySelector<HTMLButtonElement>("button[data-template]:not(:disabled)")?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!boundaryRef.current?.contains(event.target as Node)) onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [boundaryRef]);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label={`Add a section ${positionLabel}`}
      className="absolute left-1/2 z-30 mt-2 w-[min(92vw,40rem)] -translate-x-1/2 scroll-mb-6 border border-line bg-surface p-4 shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-cream">
          Add a section <span className="text-accent">{positionLabel}</span>
        </p>
        <button
          type="button"
          className="edit-btn rounded-sm border border-line px-2 py-1 text-xs text-muted"
          onClick={onClose}
        >
          Close
        </button>
      </div>
      <ul className="grid max-h-[26rem] grid-cols-2 gap-2 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-3">
        {SECTION_TEMPLATES.map((template) => {
          const existing = template.singleton
            ? sections.find((s) => s.type === template.type)
            : undefined;
          return (
            <li key={template.type}>
              <button
                type="button"
                data-template={template.type}
                disabled={Boolean(existing)}
                onClick={() => onPick(template.type)}
                className="edit-btn flex h-full w-full flex-col gap-2 border border-line bg-background/60 p-2.5 text-left transition hover:border-accent focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-line"
              >
                <SectionSilhouette type={template.type} />
                <span>
                  <span className="block text-sm font-semibold text-cream">{template.name}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted">
                    {template.description}
                  </span>
                  {existing ? (
                    <span className="mt-1.5 block text-[11px] font-semibold text-accent">
                      {existing.enabled
                        ? "Already on the page"
                        : "Already on the page (hidden), click Show on it instead"}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
