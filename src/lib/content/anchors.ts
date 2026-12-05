import type { SectionType } from "./sections";
import type { PageSection } from "./types";

/** In-page addresses the site has always used, so existing #links keep working. */
const BASE_ANCHOR: Record<SectionType, string> = {
  hero: "top",
  whoWeAre: "who-we-are",
  missionVision: "mission",
  values: "values",
  services: "services",
  projects: "projects",
  recognition: "recognition",
  team: "team",
  contact: "contact",
  gallery: "gallery",
  clientsMarquee: "clients",
  testimonials: "testimonials",
  stats: "stats",
  simpleText: "text",
  imageText: "image-text",
};

/** Section key → its in-page address (without "#"). Every section gets a unique one. */
export function resolveAnchors(sections: PageSection[]): Map<string, string> {
  const used = new Set<string>();
  const result = new Map<string, string>();
  for (const section of sections) {
    if (section.anchor && !used.has(section.anchor)) {
      used.add(section.anchor);
      result.set(section.key, section.anchor);
    }
  }
  for (const section of sections) {
    if (result.has(section.key)) continue;
    const base = BASE_ANCHOR[section.type] ?? section.type;
    let anchor = base;
    for (let n = 2; used.has(anchor); n += 1) anchor = `${base}-${n}`;
    used.add(anchor);
    result.set(section.key, anchor);
  }
  return result;
}

/** A fresh, unused address for a section being added. */
export function newSectionAnchor(
  type: SectionType,
  sections: PageSection[],
): string {
  const used = new Set(resolveAnchors(sections).values());
  const base = BASE_ANCHOR[type] ?? type;
  let anchor = base;
  for (let n = 2; used.has(anchor); n += 1) anchor = `${base}-${n}`;
  return anchor;
}
