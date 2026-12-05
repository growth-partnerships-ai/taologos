import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { LOCAL_LOGO_MARK, LOCAL_LOGO_MARK_LIGHT } from "@/lib/content/logo";

export const metadata: Metadata = {
  title: "Page not found — Taologos Construction",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-1 items-center justify-center px-5 py-16">
      <ThemeToggle className="absolute right-4 top-4 h-9 w-9" />
      <div className="w-full max-w-md text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LOCAL_LOGO_MARK_LIGHT}
          alt=""
          className="mx-auto h-16 w-16 object-contain dark:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LOCAL_LOGO_MARK}
          alt=""
          className="mx-auto hidden h-16 w-16 object-contain dark:block"
        />
        <p className="eyebrow mt-8">Error 404</p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl tracking-tight text-cream md:text-5xl">
          This page doesn&apos;t exist
        </h1>
        <p className="mt-4 text-muted">
          The link may be old or mistyped. Everything about Taologos is on the
          home page.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex rounded-sm bg-accent px-5 py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-ink"
        >
          Back to the home page
        </Link>
      </div>
    </main>
  );
}
