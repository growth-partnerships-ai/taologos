"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import {
  applyTheme,
  currentTheme,
  DEFAULT_THEME,
  readStoredTheme,
  saveTheme,
  subscribeToTheme,
  type Theme,
} from "@/lib/theme";

export function useTheme() {
  return useSyncExternalStore(subscribeToTheme, currentTheme, () => DEFAULT_THEME);
}

/**
 * React's development remount resets <html> attributes, dropping the theme the
 * inline script set; re-apply it before paint. Also keeps open tabs in step.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    applyTheme(readStoredTheme());
    return subscribeToTheme(() => {});
  }, []);
  return null;
}

function switchTheme(theme: Theme) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduceMotion) {
    saveTheme(theme);
    return;
  }
  document.startViewTransition(() => saveTheme(theme));
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} theme`;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-theme-toggle={theme}
      onClick={() => switchTheme(next)}
      className={`inline-flex items-center justify-center rounded-sm border border-line text-foreground transition-colors hover:border-accent hover:text-accent-ink ${className}`}
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

function SunIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M20.2 14.6A8.2 8.2 0 0 1 9.4 3.8a8.2 8.2 0 1 0 10.8 10.8Z" />
    </svg>
  );
}
