import { NextResponse } from "next/server";
import { createReadStream } from "fs";
import { stat } from "fs/promises";
import { Readable } from "stream";
import path from "path";

/**
 * Serves private learner documents to logged-in staff only.
 *
 *   GET /api/admissions/documents/learner/<folder>/<file>
 *
 * The files live on the VPS under MEDIA_ROOT (/var/www/prod-s3). Nginx answers 404 for
 * /learner/ and /job_apply/ on prod-s3.counselindia.com, because they hold Aadhaar / PAN
 * scans. This route is under /api/admissions, so src/proxy.ts already requires a valid
 * session AND the "admissions" permission before the request reaches it.
 */
const MEDIA_ROOT = process.env.MEDIA_ROOT ? path.resolve(process.env.MEDIA_ROOT) : "";

// Only these folders under MEDIA_ROOT can be read through this route.
const ALLOWED_PREFIXES = ["learner"];

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jfif: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  pdf: "application/pdf",
};

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!MEDIA_ROOT) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parts = (await params).path || [];
  if (parts.length < 2 || !ALLOWED_PREFIXES.includes(parts[0]))
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const allowedRoot = path.join(MEDIA_ROOT, parts[0]) + path.sep;
  const filePath = path.resolve(MEDIA_ROOT, ...parts);
  if (!filePath.startsWith(allowedRoot))
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  let size: number;
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("not a file");
    size = info.size;
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ext = path.extname(filePath).slice(1).toLowerCase();
  const type = TYPES[ext];
  const name = path.basename(filePath).replace(/["\r\n]/g, "");
  const headers: Record<string, string> = {
    "Content-Type": type || "application/octet-stream",
    "Content-Length": String(size),
    // Known types open in the browser tab; anything else (e.g. .dng, .docx) downloads.
    "Content-Disposition": `${type ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(name)}`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
  };

  const stream = Readable.toWeb(createReadStream(filePath)) as unknown as ReadableStream;
  return new NextResponse(stream, { headers });
}
