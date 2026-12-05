/** Props for an <a> pointing at an editor-chosen destination; web addresses open in a new tab. */
export function linkProps(href: string) {
  return /^https?:\/\//i.test(href)
    ? { href, target: "_blank", rel: "noreferrer" }
    : { href };
}
