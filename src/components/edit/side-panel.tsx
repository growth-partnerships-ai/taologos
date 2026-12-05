"use client";

import { useEffect, useRef, type ReactNode } from "react";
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

  // The panel sits below the editor's top bar, whose height changes (e.g. the draft banner).
  useEffect(() => {
    if (!open) return;
    document.body.setAttribute("data-edit-panel-open", "");
    const bar = document.querySelector<HTMLElement>("[data-edit-topbar]");
    const sync = () =>
      document.documentElement.style.setProperty(
        "--edit-topbar-h",
        `${bar?.getBoundingClientRect().height ?? 0}px`,
      );
    sync();
    const observer = bar ? new ResizeObserver(sync) : null;
    if (bar) observer?.observe(bar, { box: "border-box" });
    return () => {
      observer?.disconnect();
      document.body.removeAttribute("data-edit-panel-open");
    };
  }, [open]);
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
        className="fixed inset-0 z-50 flex flex-col overflow-hidden border-line bg-surface outline-none md:top-[var(--edit-topbar-h,0px)] md:right-0 md:bottom-0 md:left-auto md:w-[400px] md:border-l md:shadow-[-36px_0_48px_-16px_rgba(0,0,0,0.75)] xl:shadow-none"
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
