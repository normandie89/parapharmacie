import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * Image storage.
 * - On Vercel (or anywhere BLOB_READ_WRITE_TOKEN is set): Vercel Blob, public URLs.
 * - Otherwise: the local disk (UPLOAD_DIR), served by app/uploads/[...path]/route.ts.
 */
export const UPLOAD_ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./uploads");

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export class UploadError extends Error {}

/** Returns true if the form field holds an actual file (not an empty file input). */
export function hasFile(value: FormDataEntryValue | null): value is File {
  return value instanceof File && value.size > 0;
}

export async function saveImage(file: File): Promise<string> {
  const ext = ALLOWED[file.type];
  if (!ext) throw new UploadError("Format d'image non supporté (JPG, PNG, WEBP, AVIF, SVG).");
  if (file.size > MAX_BYTES) throw new UploadError("Image trop lourde (5 Mo maximum).");

  const now = new Date();
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const month = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
    const blob = await put(`uploads/${month}/${randomUUID()}.${ext}`, file, { access: "public", contentType: file.type });
    return blob.url;
  }
  const folder = path.join(String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, "0"));
  const name = `${randomUUID()}.${ext}`;
  await mkdir(path.join(/*turbopackIgnore: true*/ UPLOAD_ROOT, folder), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_ROOT, folder, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${folder.split(path.sep).join("/")}/${name}`;
}

/**
 * For single-image fields rendered with <ImageField name="x">:
 * returns the new uploaded URL, null if "remove" was ticked, or the current value.
 */
export async function imageFromForm(fd: FormData, field: string, current: string | null): Promise<string | null> {
  const file = fd.get(field);
  if (hasFile(file)) return saveImage(file);
  if (fd.get(`${field}Remove`) === "on") return null;
  return current;
}
