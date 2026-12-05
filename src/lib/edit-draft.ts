import type { SiteContent } from "@/lib/content/types";

export type EditDraft = {
  content: SiteContent;
  savedAt: string;
  baseUpdatedAt: string | null;
};

const PREFIX = "taologos-edit-draft:";

function key(email: string) {
  return `${PREFIX}${email.toLowerCase()}`;
}

export function readDraft(email: string): EditDraft | null {
  try {
    const raw = window.localStorage.getItem(key(email));
    if (!raw) return null;
    const draft = JSON.parse(raw) as EditDraft;
    return draft?.content?.sections ? draft : null;
  } catch {
    return null;
  }
}

export function writeDraft(email: string, draft: EditDraft) {
  try {
    window.localStorage.setItem(key(email), JSON.stringify(draft));
  } catch {
    // Storage full or blocked: the backup is best-effort.
  }
}

export function clearDraft(email: string) {
  try {
    window.localStorage.removeItem(key(email));
  } catch {
    // ignore
  }
}
