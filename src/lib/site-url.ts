/**
 * Public address of the site. On Vercel this is the project's production
 * domain (a connected custom domain takes over automatically), so a stale
 * NEXT_PUBLIC_SITE_URL can't point search engines at a dead address.
 * NEXT_PUBLIC_SITE_URL is only used off Vercel.
 */
export function siteUrl() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  return "http://localhost:3000";
}
