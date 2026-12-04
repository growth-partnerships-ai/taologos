"use client";

import { useEffect, type RefObject } from "react";

function canScroll(el: HTMLElement, deltaX: number, deltaY: number) {
  const style = getComputedStyle(el);
  if (deltaY !== 0 && /(auto|scroll)/.test(style.overflowY)) {
    const max = el.scrollHeight - el.clientHeight;
    if (max > 0 && (deltaY < 0 ? el.scrollTop > 0 : el.scrollTop < max - 1)) {
      return true;
    }
  }
  if (deltaX !== 0 && /(auto|scroll)/.test(style.overflowX)) {
    const max = el.scrollWidth - el.clientWidth;
    if (max > 0 && (deltaX < 0 ? el.scrollLeft > 0 : el.scrollLeft < max - 1)) {
      return true;
    }
  }
  return false;
}

/**
 * Keeps wheel and touch scrolling inside `ref`: the page behind never scrolls,
 * even when the panel is at its top/bottom or has nothing to scroll.
 */
export function useContainedScroll(ref: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    const root = ref.current;
    if (!root || !active) return;

    const scrollsInside = (target: EventTarget | null, dx: number, dy: number) => {
      let el = target instanceof HTMLElement ? target : null;
      while (el && root.contains(el)) {
        if (canScroll(el, dx, dy)) return true;
        if (el === root) break;
        el = el.parentElement;
      }
      return false;
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      if (!scrollsInside(event.target, event.deltaX, event.deltaY)) {
        event.preventDefault();
      }
    };

    let lastY = 0;
    let lastX = 0;
    const onTouchStart = (event: TouchEvent) => {
      lastY = event.touches[0]?.clientY ?? 0;
      lastX = event.touches[0]?.clientX ?? 0;
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch || event.touches.length > 1) return;
      const dy = lastY - touch.clientY;
      const dx = lastX - touch.clientX;
      lastY = touch.clientY;
      lastX = touch.clientX;
      if (!scrollsInside(event.target, dx, dy) && event.cancelable) {
        event.preventDefault();
      }
    };

    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchmove", onTouchMove);
    };
  }, [ref, active]);
}
