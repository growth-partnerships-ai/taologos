"use client";

import { useCallback, useRef } from "react";
import { TemplatePopover } from "@/components/edit/template-popover";
import type { SectionType } from "@/lib/content/sections";
import type { PageSection } from "@/lib/content/types";

type Props = {
  active: boolean;
  positionLabel: string;
  sections: PageSection[];
  onToggle: () => void;
  onClose: () => void;
  onPick: (type: SectionType) => void;
};

/** "+" between sections; opens the section picker below it. */
export function SectionInserter({ active, positionLabel, sections, onToggle, onClose, onPick }: Props) {
  const boundaryRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    onClose();
    buttonRef.current?.focus({ preventScroll: true });
  }, [onClose]);

  return (
    <div ref={boundaryRef} className="relative">
      <div className="group relative z-10 -my-1 flex h-8 items-center justify-center">
        <div
          className={`absolute inset-x-8 h-px transition ${
            active
              ? "bg-accent shadow-[0_0_12px_rgba(240,120,24,0.8)]"
              : "bg-line group-hover:bg-accent/70 group-hover:shadow-[0_0_10px_rgba(240,120,24,0.45)]"
          }`}
        />
        <button
          ref={buttonRef}
          type="button"
          aria-label={`Add section here (${positionLabel})`}
          aria-expanded={active}
          onClick={onToggle}
          className={`edit-btn peer relative flex h-8 w-8 items-center justify-center rounded-full border text-lg leading-none transition ${
            active
              ? "border-accent bg-accent text-on-accent shadow-[0_0_16px_rgba(240,120,24,0.7)]"
              : "border-line bg-surface text-cream group-hover:border-accent group-hover:text-accent-ink"
          }`}
        >
          +
        </button>
        {active ? null : (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 ml-6 whitespace-nowrap rounded-sm border border-accent/50 bg-surface px-2 py-1 text-xs text-cream opacity-0 transition group-hover:opacity-100 peer-focus-visible:opacity-100"
          >
            Add section here
          </span>
        )}
      </div>
      {active ? (
        <TemplatePopover
          positionLabel={positionLabel}
          sections={sections}
          boundaryRef={boundaryRef}
          onClose={close}
          onPick={onPick}
        />
      ) : null}
    </div>
  );
}
