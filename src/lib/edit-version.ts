import { getEditWriteClient } from "@/lib/edit-users";

export type EditVersion = { updatedAt: string | null; updatedBy: string | null };

/** When and by whom the editor snapshot was last saved (fresh, not cached). */
export async function readEditVersion(): Promise<EditVersion> {
  const client = getEditWriteClient();
  if (!client) return { updatedAt: null, updatedBy: null };
  const row = await client.fetch<{ updatedAt?: string; updatedBy?: string } | null>(
    `*[_id == "siteEditState"][0]{ updatedAt, updatedBy }`,
  );
  return { updatedAt: row?.updatedAt ?? null, updatedBy: row?.updatedBy ?? null };
}
