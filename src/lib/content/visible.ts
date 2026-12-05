import type { PageSection, SiteContent } from "./types";

const filled = (...values: Array<string | undefined | null>) =>
  values.some((value) => Boolean(value?.trim()));

/** Drops list items that were added but never filled in, so they don't show on the site. */
export function visibleSection(section: PageSection): PageSection {
  switch (section.type) {
    case "whoWeAre":
      return {
        ...section,
        data: {
          ...section.data,
          credentials: section.data.credentials.filter((c) => filled(c)),
        },
      };
    case "values":
    case "services":
      return {
        ...section,
        data: {
          ...section.data,
          items: section.data.items.filter((i) =>
            filled(i.title, i.description),
          ),
        },
      } as PageSection;
    case "stats":
      return {
        ...section,
        data: {
          ...section.data,
          items: section.data.items.filter((i) =>
            filled(i.number, i.label, i.detail),
          ),
        },
      };
    case "testimonials":
      return {
        ...section,
        data: {
          ...section.data,
          items: section.data.items.filter((i) => filled(i.quote, i.name)),
        },
      };
    case "team":
      return {
        ...section,
        data: {
          ...section.data,
          members: section.data.members.filter((m) =>
            filled(m.name, m.role, m.bio, m.photo),
          ),
        },
      };
    case "recognition":
      return {
        ...section,
        data: {
          ...section.data,
          items: section.data.items
            .filter((c) => filled(c.title, c.issuer, c.recipient, c.projectLabel, c.summary, c.image))
            .map((c) => ({
              ...c,
              highlights: c.highlights.filter((h) => filled(h)),
            })),
        },
      };
    case "gallery":
      return {
        ...section,
        data: {
          ...section.data,
          images: section.data.images.filter((i) => filled(i.src)),
        },
      };
    case "clientsMarquee":
      return {
        ...section,
        data: {
          ...section.data,
          logos: section.data.logos.filter((l) => filled(l.image)),
        },
      };
    default:
      return section;
  }
}

export function visibleNavLinks(links: SiteContent["nav"]["links"]) {
  return links.filter((link) => filled(link.label));
}

export function visibleContacts(contacts: SiteContent["contacts"]) {
  return contacts.filter((entry) => filled(entry.value));
}
