/** Prefer the cropped local mark when Sanity still has the padded official upload. */
const PADDED_OFFICIAL_MARK =
  /bc6b59788d24f6ffd7aeb2401a13bfd1d745d970|-639x469(?:\.png)?/i;

export const LOCAL_LOGO_MARK = "/images/logo-mark-official.png";
/** Same mark from the official light-background logo, for the light theme. */
export const LOCAL_LOGO_MARK_LIGHT = "/images/logo-mark-official-light.png";

export function resolveBrandLogo(url?: string | null) {
  if (!url) return LOCAL_LOGO_MARK;
  if (PADDED_OFFICIAL_MARK.test(url)) return LOCAL_LOGO_MARK;
  return url;
}

/** Only the standard mark has a light-theme version; an uploaded logo is shown as-is in both themes. */
export function lightThemeLogo(resolved: string) {
  return resolved === LOCAL_LOGO_MARK ? LOCAL_LOGO_MARK_LIGHT : null;
}
