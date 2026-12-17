/**
 * Client-safe helpers for recognising files this admin manages (and may replace/delete).
 *
 * "Managed" = uploaded through /api/upload: either on Cloudinary, or on our own media
 * server (NEXT_PUBLIC_MEDIA_BASE_URL, e.g. https://prod-s3.counselindia.com) under /uploads/.
 * Files migrated from the old S3 bucket (counsellor/, courses/, blog/ …) are NOT managed:
 * they are never deleted automatically.
 */
export const MEDIA_BASE_URL = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "").replace(/\/+$/, "");
export const MEDIA_UPLOAD_PREFIX = "uploads";

export function isLocalMediaUrl(url: unknown): url is string {
  return (
    typeof url === "string" &&
    !!MEDIA_BASE_URL &&
    url.startsWith(`${MEDIA_BASE_URL}/${MEDIA_UPLOAD_PREFIX}/`)
  );
}

export function isManagedMediaUrl(url: unknown): url is string {
  return typeof url === "string" && (url.includes("cloudinary.com") || isLocalMediaUrl(url));
}
