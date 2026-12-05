import type { ContactEntry } from "./types";

export const CONTACT_KINDS: {
  kind: ContactEntry["kind"];
  label: string;
  placeholder: string;
}[] = [
  { kind: "phone", label: "Phone", placeholder: "e.g. +251 91 012 7252" },
  { kind: "email", label: "Email", placeholder: "e.g. info@taologos.com" },
  {
    kind: "address",
    label: "Address",
    placeholder: "e.g. Bole, Addis Ababa, Ethiopia",
  },
  { kind: "other", label: "Other", placeholder: "e.g. Mon–Sat, 8:30–17:30" },
];

/** The link a contact entry opens, built from its type: phones call, emails open a new email. */
export function contactHref(entry: ContactEntry): string | undefined {
  const value = entry.value.trim();
  if (!value) return undefined;
  if (entry.kind === "phone") {
    const digits = value.replace(/[^\d+]/g, "");
    return digits ? `tel:${digits}` : undefined;
  }
  if (entry.kind === "email") return `mailto:${value}`;
  return undefined;
}
