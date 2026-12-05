/** Client-side image preparation and upload for the editor. */

const MAX_WIDTH = 2400;
/** Files at or under this size and width are uploaded as they are. */
const KEEP_ORIGINAL_BYTES = 1_200_000;
const JPEG_QUALITY = 0.85;
/** Matches the upload route's limit (Vercel rejects request bodies over ~4.5 MB). */
const MAX_UPLOAD_BYTES = 4_400_000;

export class UploadError extends Error {}

export const UPLOAD_MESSAGES = {
  notImage: "That file isn't an image. Please choose a JPG, PNG or WebP photo.",
  heic: "This photo format (HEIC) can't be used. Please choose a JPG, PNG or WebP photo.",
  unreadable:
    "This image couldn't be opened. Please choose a JPG, PNG or WebP photo.",
  tooLarge: "This image is too large to upload. Please choose a smaller photo.",
  offline: "Upload failed. Check your internet connection and try again.",
  signedOut: "You've been signed out. Sign in again, then upload the image.",
  generic: "Upload failed. Please try again.",
};

function isHeic(file: File) {
  return /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

function renamed(name: string, type: string) {
  const ext = type === "image/webp" ? "webp" : "jpg";
  const base = name.replace(/\.[^.]+$/, "") || "photo";
  return `${base}.${ext}`;
}

/** Shrinks large photos to at most 2400px wide; keeps transparency for PNG/WebP. */
export async function prepareImage(file: File): Promise<File> {
  if (isHeic(file)) throw new UploadError(UPLOAD_MESSAGES.heic);
  if (!file.type.startsWith("image/"))
    throw new UploadError(UPLOAD_MESSAGES.notImage);
  if (file.type === "image/svg+xml" || file.type === "image/gif") return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new UploadError(UPLOAD_MESSAGES.unreadable);
  }

  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  if (scale === 1 && file.size <= KEEP_ORIGINAL_BYTES) {
    bitmap.close();
    return file;
  }

  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const type =
    file.type === "image/png" || file.type === "image/webp"
      ? "image/webp"
      : "image/jpeg";
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, JPEG_QUALITY),
  );
  if (!blob || (scale === 1 && blob.size >= file.size)) return file;
  return new File([blob], renamed(file.name, type), {
    type,
    lastModified: Date.now(),
  });
}

/** Prepares and uploads one image; resolves to its URL or throws UploadError with a friendly message. */
export async function uploadImage(
  file: File,
  onStage?: (stage: "preparing" | "uploading") => void,
) {
  onStage?.("preparing");
  const prepared = await prepareImage(file);
  if (prepared.size > MAX_UPLOAD_BYTES)
    throw new UploadError(UPLOAD_MESSAGES.tooLarge);
  onStage?.("uploading");
  const form = new FormData();
  form.append("file", prepared);
  let res: Response;
  try {
    res = await fetch("/api/edit/upload", { method: "POST", body: form });
  } catch {
    throw new UploadError(UPLOAD_MESSAGES.offline);
  }
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    url?: string;
  };
  if (res.ok && data.url) return data.url;
  if (res.status === 401) throw new UploadError(UPLOAD_MESSAGES.signedOut);
  if (res.status === 413) throw new UploadError(UPLOAD_MESSAGES.tooLarge);
  if (res.status === 415) throw new UploadError(UPLOAD_MESSAGES.notImage);
  throw new UploadError(UPLOAD_MESSAGES.generic);
}

export function uploadErrorMessage(error: unknown) {
  return error instanceof UploadError ? error.message : UPLOAD_MESSAGES.generic;
}
