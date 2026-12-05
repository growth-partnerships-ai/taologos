/**
 * Public address of the site. NEXT_PUBLIC_SITE_URL wins (set it once a custom
 * domain is connected); otherwise Vercel's production domain for the project.
 */
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
