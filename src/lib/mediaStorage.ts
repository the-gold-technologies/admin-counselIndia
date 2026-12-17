import { randomUUID } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { MEDIA_BASE_URL, MEDIA_UPLOAD_PREFIX, isLocalMediaUrl } from "@/lib/mediaUrl";

/**
 * Stores uploads on the VPS disk, served by Nginx at NEXT_PUBLIC_MEDIA_BASE_URL.
 *
 *   MEDIA_ROOT=/var/www/prod-s3                                  (server only)
 *   NEXT_PUBLIC_MEDIA_BASE_URL=https://prod-s3.counselindia.com  (also used in the browser)
 *
 * Files land in  <MEDIA_ROOT>/uploads/<folder>/<yyyy>/<mm>/<uuid>-<name>.<ext>
 * This is the only upload target: when MEDIA_ROOT is not set, /api/upload refuses uploads.
 * Local dev: MEDIA_ROOT=./public and NEXT_PUBLIC_MEDIA_BASE_URL=http://localhost:3001
 * (Next serves public/uploads/… itself).
 */
const MEDIA_ROOT = process.env.MEDIA_ROOT ? path.resolve(process.env.MEDIA_ROOT) : "";
const UPLOAD_ROOT = MEDIA_ROOT ? path.join(MEDIA_ROOT, MEDIA_UPLOAD_PREFIX) : "";

export const MAX_UPLOAD_BYTES = Number(process.env.MEDIA_MAX_UPLOAD_MB || 25) * 1024 * 1024;

// Extension allow-list. SVG/HTML are deliberately excluded: served from our own domain they
// could run scripts in a visitor's browser.
const ALLOWED: Record<string, string[]> = {
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  webp: ["image/webp"],
  gif: ["image/gif"],
  avif: ["image/avif"],
  ico: ["image/x-icon", "image/vnd.microsoft.icon"],
  pdf: ["application/pdf"],
  mp4: ["video/mp4"],
  webm: ["video/webm"],
};

export function isLocalStorageEnabled(): boolean {
  return !!(MEDIA_ROOT && MEDIA_BASE_URL);
}

function slugify(input: string, fallback: string): string {
  const s = input
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .toLowerCase()
    .slice(0, 60);
  return s || fallback;
}

/** "counselindia/blog" → "blog"; strips anything that could escape the upload folder. */
function safeFolder(folder: string): string {
  const parts = (folder || "misc")
    .split("/")
    .map((p) => slugify(p, ""))
    .filter((p) => p && p !== "." && p !== ".." && p !== "counselindia");
  return parts.join("/") || "misc";
}

export interface SavedFile {
  url: string;
  publicId: string; // path relative to MEDIA_ROOT, e.g. uploads/blog/2026/12/…png
}

export async function saveUploadedFile(file: File, folder: string): Promise<SavedFile> {
  if (!isLocalStorageEnabled()) throw new Error("Local media storage is not configured");
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`File is too large (max ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB)`);
  }

  const originalName = file.name || "file";
  const ext = path.extname(originalName).slice(1).toLowerCase();
  const allowedTypes = ALLOWED[ext];
  if (!allowedTypes) {
    throw new Error(`File type .${ext || "?"} is not allowed`);
  }
  if (file.type && !allowedTypes.includes(file.type)) {
    throw new Error(`File content (${file.type}) does not match .${ext}`);
  }

  const now = new Date();
  const relDir = path.join(
    MEDIA_UPLOAD_PREFIX,
    safeFolder(folder),
    String(now.getFullYear()),
    String(now.getMonth() + 1).padStart(2, "0")
  );
  const base = slugify(path.basename(originalName, path.extname(originalName)), "file");
  const fileName = `${randomUUID().slice(0, 8)}-${base}.${ext}`;

  const absDir = path.join(MEDIA_ROOT, relDir);
  const absPath = path.join(absDir, fileName);
  if (!absPath.startsWith(UPLOAD_ROOT + path.sep)) throw new Error("Invalid upload path");

  await mkdir(absDir, { recursive: true, mode: 0o755 });
  await writeFile(absPath, Buffer.from(await file.arrayBuffer()), {
    mode: 0o644,
    flag: "wx",
  });

  const publicId = path.posix.join(...relDir.split(path.sep), fileName);
  return { url: `${MEDIA_BASE_URL}/${publicId}`, publicId };
}

/** Deletes a file we uploaded. Never touches anything outside <MEDIA_ROOT>/uploads/. */
export async function deleteLocalFileByUrl(url: string): Promise<boolean> {
  if (!isLocalStorageEnabled() || !isLocalMediaUrl(url)) return false;
  try {
    const rel = decodeURIComponent(new URL(url).pathname).replace(/^\/+/, "");
    const absPath = path.resolve(MEDIA_ROOT, rel);
    if (!absPath.startsWith(UPLOAD_ROOT + path.sep)) return false;
    await unlink(absPath);
    console.log(`[Media] Deleted ${rel}`);
    return true;
  } catch (err: any) {
    if (err?.code !== "ENOENT") console.error(`[Media] Could not delete ${url}:`, err);
    return false;
  }
}
