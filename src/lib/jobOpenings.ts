import fs from "fs";
import path from "path";

/** One opening as stored in prisma/job-openings-data.json (the starting data for the JobOpening table). */
export interface JobOpeningSeed {
  title: string;
  slug: string;
  summary: string;
  description: string;
  applyUrl: string;
  order?: number;
  isActive?: boolean;
}

export function readJobOpeningSeed(): JobOpeningSeed[] {
  try {
    const jsonPath = path.join(process.cwd(), "prisma", "job-openings-data.json");
    if (fs.existsSync(jsonPath)) return JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  } catch (err) {
    console.warn("Could not read job-openings-data.json:", err);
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

/** "Apply Now" must be an http(s) link or a mailto: address. Null when it is not. */
export function cleanApplyUrl(value: unknown): string | null {
  const v = String(value ?? "").trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    return ["https:", "http:", "mailto:"].includes(u.protocol) ? v : null;
  } catch {
    return null;
  }
}
