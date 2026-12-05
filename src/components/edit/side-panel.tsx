"use client";

import { useRef, type ReactNode } from "react";
import { useContainedScroll } from "@/components/edit/use-contained-scroll";
import { useLayer } from "@/components/edit/use-layer";

type Props = {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  /** Changes when the panel switches to something else, so focus moves back to the panel. */
  focusKey?: string;
  /** Decision 11A: full-screen sheet on small screens; 10B: ~400px on desktop */
};

export function EditSidePanel({
  open,
  title,
  children,
  onClose,
  footer,
  focusKey,
}: Props) {
  const asideRef = useRef<HTMLElement>(null);
  useContainedScroll(asideRef, open);
  useLayer({ active: open, onEscape: onClose, container: asideRef, focusKey });
  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Close panel"
        className="edit-btn fixed inset-0 z-40 bg-black/50 md:hidden"
        onClick={onClose}
      />
      <aside
        ref={asideRef}
        className="fixed inset-0 z-50 flex flex-col overflow-hidden border-line bg-surface outline-none md:inset-y-0 md:right-0 md:left-auto md:w-[400px] md:border-l"
        role="region"
        aria-label={`Edit ${title}`}
        tabIndex={-1}
        data-edit-panel
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-[family-name:var(--font-display)] text-lg text-cream">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="edit-btn rounded-sm border border-line px-2 py-1 text-xs text-cream"
          >
            Close
          </button>
        </div>
        <div
          data-panel-scroll
          className="flex-1 overflow-y-auto overscroll-contain px-4 py-4"
        >
          {children}
        </div>
        {footer ? (
          <div className="border-t border-line px-4 py-3">{footer}</div>
        ) : null}
      </aside>
    </>
  );
}
