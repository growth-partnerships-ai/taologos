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
 * The original content reused four company-profile slides (each printed with one
 * project's name and location) across many projects. Matched by local path or by
 * Sanity asset id (the SHA-1 of the file). Photos uploaded later are never touched,
 * so the same photo may be used on several projects on purpose.
 */
const BROCHURE_SLIDES = [
  { path: "/images/project-01.jpg", assetId: "7a051d2de69d19641071dbe4923c9a9e3b775ab3" },
  { path: "/images/project-03.jpg", assetId: "a48aaf071a5d4a343a58dbb2bdf2d8d4163a484a" },
  { path: "/images/project-08.jpg", assetId: "ac23c16c5ca37b9e1f4c9e10ee267ad5b0a12696" },
  { path: "/images/project-10.jpg", assetId: "2ae3d6053dab204d41ef54fc513caf87c07df0c2" },
];

function brochureSlideKey(image: string): string | null {
  const slide = BROCHURE_SLIDES.find(
    (s) => image === s.path || image.includes(`/${s.assetId}-`),
  );
  return slide?.path ?? null;
}

/** Each brochure slide stays only on the first project (display order) that uses it. */
function dropBorrowedBrochureSlides(items: ProjectItem[]): ProjectItem[] {
  const seen = new Set<string>();
  return items.map((p) => {
    const key = p.image ? brochureSlideKey(p.image) : null;
    if (!key) return p;
    if (seen.has(key)) return { ...p, image: "" };
    seen.add(key);
    return p;
  });
}

export function normalizeProjectsSection(data: ProjectsData): ProjectsData {
  const ordered = normalizeProjectOrder(data);
  const items = dropBorrowedBrochureSlides(ordered.items);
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

/** Re-sorts and renumbers projects only (no photo clean-up); used after editor undo. */
export function normalizeSiteProjectOrder(content: SiteContent): SiteContent {
  return {
    ...content,
    sections: content.sections.map((section): PageSection =>
      section.type === "projects"
        ? { ...section, data: { ...section.data, ...normalizeProjectOrder(section.data) } }
        : section,
    ),
  };
}
