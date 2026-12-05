"use client";

/** Decision 21A+C: exact copy, small screens only. */
export function EditDesktopWarning() {
  return (
    <div className="block border-b border-warning-base/40 bg-warning-base/15 px-4 py-2 text-center text-sm text-warning md:hidden">
      For best results, edit this website on a desktop computer.
    </div>
  );
}
