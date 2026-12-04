import type {
  PageSection,
  ProjectGroupMeta,
  ProjectItem,
  ProjectsData,
  SiteContent,
} from "./types";

/** Projects in display order: category order first, then order within each category. */
export function orderProjects(
  groups: ProjectGroupMeta[],
  items: ProjectItem[],
): ProjectItem[] {
  const known = new Set(groups.map((g) => g.id));
  return [
    ...groups.flatMap((g) => items.filter((p) => p.group === g.id)),
    ...items.filter((p) => !known.has(p.group)),
  ];
}

/** Re-sorts items into display order and numbers them 01, 02, … in that order. */
export function normalizeProjectOrder(
  data: Pick<ProjectsData, "groups" | "items">,
): Pick<ProjectsData, "items" | "projectIds"> {
  const items = orderProjects(data.groups, data.items).map((p, index) => ({
    ...p,
    number: String(index + 1).padStart(2, "0"),
  }));
  return { items, projectIds: items.map((p) => p.id) };
}

/**
 * Early content reused one company-profile slide across many projects, so cards
 * showed another project's name and location. Only the first project (in display
 * order) using a photo keeps it; the rest fall back to the "photo coming soon" card.
 */
function dropBorrowedPhotos(items: ProjectItem[]): ProjectItem[] {
  const seen = new Set<string>();
  return items.map((p) => {
    const image = p.image?.trim() || "";
    if (!image) return { ...p, image: "" };
    if (seen.has(image)) return { ...p, image: "" };
    seen.add(image);
    return p;
  });
}

export function normalizeProjectsSection(data: ProjectsData): ProjectsData {
  const ordered = normalizeProjectOrder(data);
  const items = dropBorrowedPhotos(ordered.items);
  return { ...data, items, projectIds: ordered.projectIds };
}

export function normalizeSiteProjects(content: SiteContent): SiteContent {
  return {
    ...content,
    sections: content.sections.map((section): PageSection =>
      section.type === "projects"
        ? { ...section, data: normalizeProjectsSection(section.data) }
        : section,
    ),
  };
}
