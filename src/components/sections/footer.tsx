function currentYear() {
  return new Date().getFullYear();
}

export function SiteFooter({
  note,
  tagline,
  legalName,
}: {
  note: string;
  tagline: string;
  legalName?: string;
}) {
  return (
    <footer className="border-t border-line px-5 py-10 md:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-muted">{note}</p>
        <p className="font-[family-name:var(--font-display)] text-sm tracking-wide text-accent-ink">
          {tagline}
        </p>
      </div>
      {legalName?.trim() ? (
        <p className="mx-auto mt-6 max-w-7xl text-xs text-muted">
          © {currentYear()} {legalName.trim()}. All rights reserved.
        </p>
      ) : null}
    </footer>
  );
}
