import fs from "fs";
import path from "path";

/** One e-book as stored in prisma/ebooks-data.json (the starting data for the Ebook table). */
export interface EbookSeed {
  name: string;
  slug: string;
  image: string;
  downloadUrl: string;
  category?: string | null;
  order?: number;
  isActive?: boolean;
}

export function readEbookSeed(): EbookSeed[] {
  try {
    const jsonPath = path.join(process.cwd(), "prisma", "ebooks-data.json");
    if (fs.existsSync(jsonPath)) return JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  } catch (err) {
    console.warn("Could not read ebooks-data.json:", err);
  }
  return [];
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

/**
 * Cover and PDF locations are either a file on the website (/ebook/...) or an uploaded
 * http(s) URL. Anything else (javascript:, data:, relative paths) is rejected.
 * Returns the cleaned value, or null when it is not allowed.
 */
export function cleanAssetUrl(value: unknown): string | null {
  const v = String(value ?? "").trim();
  if (!v) return null;
  if (v.startsWith("/") && !v.startsWith("//") && !v.includes("..")) return v;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? v : null;
  } catch {
    return null;
  }
}

export function isPdfUrl(value: string): boolean {
  return /\.pdf$/i.test(value.split(/[?#]/)[0]);
}
