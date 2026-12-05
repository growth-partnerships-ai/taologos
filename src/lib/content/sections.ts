export type SectionType =
  | "hero"
  | "whoWeAre"
  | "missionVision"
  | "values"
  | "services"
  | "projects"
  | "recognition"
  | "contact"
  | "team"
  | "gallery"
  | "clientsMarquee"
  | "testimonials"
  | "stats"
  | "simpleText"
  | "imageText";

/** @deprecated use SectionType */
export type SectionId = SectionType;

export const DEFAULT_SECTION_ORDER: SectionType[] = [
  "hero",
  "whoWeAre",
  "missionVision",
  "values",
  "services",
  "projects",
  "recognition",
  "contact",
];

export const SECTION_TYPE_TO_ID: Record<string, SectionType> = {
  heroSection: "hero",
  whoWeAreSection: "whoWeAre",
  missionVisionSection: "missionVision",
  valuesSection: "values",
  servicesSection: "services",
  projectsSection: "projects",
  recognitionSection: "recognition",
  contactSection: "contact",
  teamSection: "team",
  gallerySection: "gallery",
  clientsMarqueeSection: "clientsMarquee",
  testimonialsSection: "testimonials",
  statsSection: "stats",
  simpleTextSection: "simpleText",
  imageTextSection: "imageText",
};

export const SECTION_ID_TO_SANITY_TYPE: Record<SectionType, string> = {
  hero: "heroSection",
  whoWeAre: "whoWeAreSection",
  missionVision: "missionVisionSection",
  values: "valuesSection",
  services: "servicesSection",
  projects: "projectsSection",
  recognition: "recognitionSection",
  contact: "contactSection",
  team: "teamSection",
  gallery: "gallerySection",
  clientsMarquee: "clientsMarqueeSection",
  testimonials: "testimonialsSection",
  stats: "statsSection",
  simpleText: "simpleTextSection",
  imageText: "imageTextSection",
};

export type SectionTemplate = {
  type: SectionType;
  name: string;
  description: string;
  /** Decision 48C */
  singleton?: boolean;
};

/** Picker list, in the order shown. */
export const SECTION_TEMPLATES: SectionTemplate[] = [
  { type: "hero", name: "Hero", description: "Big photo with a headline and two buttons", singleton: true },
  { type: "whoWeAre", name: "Who we are", description: "Company story with a short list of strengths" },
  { type: "missionVision", name: "Mission & vision", description: "Two side-by-side boxes for mission and vision" },
  { type: "values", name: "Values", description: "Grid of numbered value cards" },
  { type: "services", name: "Services", description: "List of services over a background photo" },
  { type: "projects", name: "Projects", description: "Project portfolio grouped by category" },
  { type: "recognition", name: "Recognition", description: "Certificates and awards" },
  { type: "team", name: "Team", description: "Cards with people's photos, names and roles" },
  { type: "contact", name: "Contact", description: "Contact details and a message form", singleton: true },
  { type: "gallery", name: "Image gallery", description: "Photo slideshow with arrows" },
  { type: "clientsMarquee", name: "Clients marquee", description: "Client logos sliding across the page" },
  { type: "testimonials", name: "Testimonials", description: "Client quotes in cards" },
  { type: "stats", name: "Stats", description: "Big numbers with short labels" },
  { type: "simpleText", name: "Simple text", description: "A title and a paragraph" },
  { type: "imageText", name: "Image + text", description: "A photo beside a block of text" },
];

export function sectionName(type: SectionType) {
  return SECTION_TEMPLATES.find((t) => t.type === type)?.name || type;
}
