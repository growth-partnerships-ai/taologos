import { TextBlock } from "@/components/text-block";
import type { TeamData } from "@/lib/content/types";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    (parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")
  ).toUpperCase();
}

export function Team({ content }: { content: TeamData }) {
  if (!content.members.length) return null;

  return (
    <section className="section-pad border-t border-line">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="eyebrow">{content.eyebrow}</p>
          <h2 className="mt-4 font-[family-name:var(--font-display)] text-4xl tracking-tight text-cream md:text-5xl">
            {content.title}
          </h2>
          <TextBlock text={content.intro} className="mt-4 text-muted" />
        </div>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {content.members.map((member) => (
            <li
              key={member.id}
              className="overflow-hidden border border-line bg-surface/40"
            >
              <div className="aspect-[4/3] overflow-hidden bg-background">
                {member.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={member.photo}
                    alt={member.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-full w-full items-center justify-center font-[family-name:var(--font-display)] text-6xl text-accent-ink/80"
                  >
                    {initials(member.name)}
                  </div>
                )}
              </div>
              <div className="p-6">
                <h3 className="font-[family-name:var(--font-display)] text-2xl text-cream">
                  {member.name}
                </h3>
                <p className="mt-1 text-sm uppercase tracking-[0.14em] text-accent-ink">
                  {member.role}
                </p>
                {member.bio ? (
                  <TextBlock
                    text={member.bio}
                    className="mt-4 text-sm leading-relaxed text-muted"
                  />
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
