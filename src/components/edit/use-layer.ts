"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Panels, pop-ups and dialogs stack: Escape only ever closes the top one.
 * While the cursor is in a text field, the first Escape just leaves the field.
 */
type Layer = {
  onEscape: () => void;
  container: RefObject<HTMLElement | null>;
  trap: boolean;
};

const stack: Layer[] = [];

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

const NON_TEXT_INPUTS = new Set([
  "checkbox",
  "radio",
  "button",
  "submit",
  "reset",
  "file",
  "range",
  "color",
  "image",
]);

function isTextField(el: Element) {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)
    return true;
  if (el instanceof HTMLInputElement) return !NON_TEXT_INPUTS.has(el.type);
  return el instanceof HTMLElement && el.isContentEditable;
}

function focusables(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.closest("[inert]") && el.getClientRects().length > 0,
  );
}

function onKeyDown(event: KeyboardEvent) {
  const topLayer = stack[stack.length - 1];
  if (event.key === "Tab" && topLayer?.trap && topLayer.container.current) {
    trapTab(event, topLayer.container.current);
    return;
  }
  if (event.key !== "Escape" || event.defaultPrevented) return;
  // A keyboard drag uses Escape to cancel the drag.
  if (document.body.classList.contains("is-dragging")) return;
  const top = stack[stack.length - 1];
  if (!top) return;
  const container = top.container.current;
  const active = document.activeElement;
  event.preventDefault();
  if (
    container &&
    active &&
    container.contains(active) &&
    isTextField(active)
  ) {
    container.focus({ preventScroll: true });
    return;
  }
  top.onEscape();
}

function trapTab(event: KeyboardEvent, root: HTMLElement) {
  if (event.key !== "Tab") return;
  const items = focusables(root);
  if (!items.length) {
    event.preventDefault();
    root.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (
    event.shiftKey &&
    (active === first || active === root || !root.contains(active))
  ) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !root.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Registers a panel or dialog as the top layer while `active`.
 * - Escape closes it (two-step inside text fields).
 * - On open, focus moves to `initialFocus` (or the container); on close it returns where it was.
 * - `trap` keeps Tab inside, for true pop-ups.
 * - `focusKey` re-focuses the container when it changes while open (e.g. switching sections).
 */
export function useLayer({
  active,
  onEscape,
  container,
  initialFocus,
  trap = false,
  focusKey,
}: {
  active: boolean;
  onEscape: () => void;
  container: RefObject<HTMLElement | null>;
  initialFocus?: RefObject<HTMLElement | null>;
  trap?: boolean;
  focusKey?: string;
}) {
  const onEscapeRef = useRef(onEscape);
  useLayoutEffect(() => {
    onEscapeRef.current = onEscape;
  });

  // A close followed straight away by a re-open (React re-running effects) must not restore focus.
  const pendingRestore = useRef<{
    frame: number;
    returnTo: HTMLElement | null;
  } | null>(null);

  useEffect(() => {
    if (!active) return;
    const layer: Layer = {
      onEscape: () => onEscapeRef.current(),
      container,
      trap,
    };
    stack.push(layer);
    if (stack.length === 1) document.addEventListener("keydown", onKeyDown);
    let returnTo =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (pendingRestore.current) {
      cancelAnimationFrame(pendingRestore.current.frame);
      returnTo = pendingRestore.current.returnTo;
      pendingRestore.current = null;
    }
    const root = container.current;
    return () => {
      const index = stack.indexOf(layer);
      if (index >= 0) stack.splice(index, 1);
      if (!stack.length) document.removeEventListener("keydown", onKeyDown);
      const lost = (el: Element | null) =>
        !el || el === document.body || Boolean(root?.contains(el));
      // Wait for the closing layer to unmount, then only restore if nothing else took focus.
      const frame = requestAnimationFrame(() => {
        pendingRestore.current = null;
        if (returnTo?.isConnected && lost(document.activeElement)) {
          returnTo.focus({ preventScroll: true });
        }
      });
      pendingRestore.current = { frame, returnTo };
    };
  }, [active, container, trap]);

  useEffect(() => {
    if (!active) return;
    const root = container.current;
    if (!root) return;
    const target = initialFocus?.current ?? root;
    if (!root.contains(document.activeElement) || focusKey !== undefined) {
      target.focus({ preventScroll: true });
    }
  }, [active, container, initialFocus, focusKey]);
}
