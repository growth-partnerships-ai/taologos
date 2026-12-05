import { linkProps } from "@/lib/content/links";
import { TextBlock } from "@/components/text-block";
import type { HeroData } from "@/lib/content/types";

export function Hero({
  content,
  tagline,
  brandName,
  brandSubtitle,
}: {
  content: HeroData;
  tagline: string;
  brandName: string;
  brandSubtitle: string;
}) {
  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden">
      <div className="absolute inset-0 -z-10">
        {content.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={content.image}
            alt={content.imageAlt?.trim() || ""}
            className="hero-image h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/40" />
      </div>

      <div className="mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-end px-5 pb-16 pt-28 md:px-8 md:pb-24">
        <p className="eyebrow reveal">{content.eyebrow}</p>
        <p className="reveal mt-4 font-[family-name:var(--font-display)] text-sm tracking-[0.28em] text-cream/80 md:text-base">
          {brandName} {brandSubtitle}
        </p>
        <h1 className="reveal mt-4 max-w-4xl font-[family-name:var(--font-display)] text-5xl leading-[0.95] tracking-tight text-cream sm:text-6xl md:text-7xl lg:text-8xl">
          {content.headline || tagline}
        </h1>
        <TextBlock
          text={content.supporting}
          className="reveal mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg"
        />
        <div className="reveal mt-10 flex flex-wrap gap-3">
          <a
            {...linkProps(content.primaryCtaHref)}
            className="rounded-sm bg-accent px-6 py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-deep"
          >
            {content.primaryCtaLabel}
          </a>
          <a
            {...linkProps(content.secondaryCtaHref)}
            className="rounded-sm border border-line px-6 py-3 text-sm font-semibold text-foreground transition hover:border-accent hover:text-accent-ink"
          >
            {content.secondaryCtaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}
