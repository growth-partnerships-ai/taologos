import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/edit-auth";
import { getActiveCmsUserById, getEditWriteClient } from "@/lib/edit-users";

export const runtime = "nodejs";

/** Vercel rejects request bodies over ~4.5 MB; the editor shrinks photos well below this. */
const MAX_BYTES = 4_400_000;

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session || session.mustChangePassword) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const client = getEditWriteClient();
  if (!client) {
    console.error("Upload failed: missing SANITY_API_WRITE_TOKEN.");
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
  if (!(await getActiveCmsUserById(session.id))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return NextResponse.json({ error: "Upload failed." }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file was sent." }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Not an image." }, { status: 415 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image too large." }, { status: 413 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const asset = await client.assets.upload("image", buffer, {
      filename: file.name || "upload.jpg",
      contentType: file.type,
    });
    return NextResponse.json({ ok: true, url: asset.url, assetId: asset._id });
  } catch (error) {
    console.error("Upload failed:", error);
    return NextResponse.json({ error: "Upload failed." }, { status: 502 });
  }
}
