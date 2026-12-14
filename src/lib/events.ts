import { Prisma } from "@prisma/client";
import { cleanAssetUrl, slugify } from "@/lib/ebooks";

export type EventSpeaker = {
  name: string;
  designation: string;
  image: string;
};

export type EventFaq = {
  question: string;
  answer: string;
};

export type EventKeyFeature = {
  title: string;
  description: string;
};

const text = (v: unknown) => String(v ?? "").trim();

/** Accepts an array or one-item-per-line text; drops empty lines. */
function lines(v: unknown): string[] {
  const list = Array.isArray(v) ? v : String(v ?? "").split("\n");
  return list.map(text).filter(Boolean);
}

function speakers(v: unknown): EventSpeaker[] | string {
  if (!Array.isArray(v)) return [];
  const out: EventSpeaker[] = [];
  for (const s of v) {
    const name = text(s?.name);
    const designation = text(s?.designation);
    const rawImage = text(s?.image);
    if (!name && !designation && !rawImage) continue; // empty row in the form
    if (!name) return "Every speaker needs a name.";
    const image = rawImage ? cleanAssetUrl(rawImage) : "";
    if (image === null) return `Speaker "${name}" has an invalid photo link.`;
    out.push({ name, designation, image });
  }
  return out;
}

function faqs(v: unknown): EventFaq[] | string {
  if (!Array.isArray(v)) return [];
  const out: EventFaq[] = [];
  for (const f of v) {
    const question = text(f?.question);
    const answer = text(f?.answer);
    if (!question && !answer) continue;
    if (!question) return "Every FAQ needs a question.";
    out.push({ question, answer });
  }
  return out;
}

function keyFeatures(v: unknown): EventKeyFeature[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((k) => ({ title: text(k?.title), description: text(k?.description) }))
    .filter((k) => k.title || k.description);
}

function httpUrl(v: unknown): string | null | undefined {
  const s = text(v);
  if (!s) return undefined; // empty = no link
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? s : null;
  } catch {
    return null;
  }
}

/**
 * Validates an event form body. With `partial` (PATCH) only the fields present are checked
 * and returned. Returns the Prisma data, or an error message for the user.
 */
export function parseEventBody(
  body: Record<string, any>,
  partial: boolean
): { data: Record<string, unknown> } | { error: string } {
  const data: Record<string, unknown> = {};
  const has = (k: string) => body[k] !== undefined || !partial;

  if (has("name")) {
    const name = text(body.name);
    if (!name) return { error: "Event name is required." };
    data.name = name;
  }
  if (body.slug !== undefined && text(body.slug)) {
    const slug = slugify(text(body.slug));
    if (!slug) return { error: "Slug cannot be empty." };
    data.slug = slug;
  }
  if (has("thumbnail")) {
    const thumbnail = cleanAssetUrl(body.thumbnail);
    if (!thumbnail) return { error: "Card image (thumbnail) is required." };
    data.thumbnail = thumbnail;
  }
  if (has("banner")) {
    if (text(body.banner)) {
      const banner = cleanAssetUrl(body.banner);
      if (!banner) return { error: "Banner image link is not valid." };
      data.banner = banner;
    } else data.banner = null;
  }
  if (has("date")) {
    const date = text(body.date);
    if (!date) return { error: "Event date is required." };
    data.date = date;
  }
  if (has("time")) data.time = text(body.time) || null;
  if (has("type")) data.type = text(body.type) || "Online";
  if (has("address")) data.address = text(body.address) || null;
  if (has("price")) {
    const price = parseInt(String(body.price ?? 0), 10);
    if (!Number.isFinite(price) || price < 0) return { error: "Price must be 0 or more." };
    data.price = price;
  }
  if (has("seats")) data.seats = text(body.seats) || null;
  if (has("paymentLink")) {
    const link = httpUrl(body.paymentLink);
    if (link === null) return { error: "Registration / payment link must start with https://" };
    data.paymentLink = link ?? null;
  }
  for (const k of ["about", "perks", "areasFocused", "keyBenefits"]) {
    if (has(k)) data[k] = lines(body[k]);
  }
  if (has("keyFeatures")) {
    const kf = keyFeatures(body.keyFeatures);
    data.keyFeatures = kf.length ? kf : Prisma.DbNull;
  }
  if (has("speakers")) {
    const s = speakers(body.speakers);
    if (typeof s === "string") return { error: s };
    data.speakers = s;
  }
  if (has("faqs")) {
    const f = faqs(body.faqs);
    if (typeof f === "string") return { error: f };
    data.faqs = f;
  }
  if (has("showOnHome")) data.showOnHome = Boolean(body.showOnHome);
  if (body.homeOrder !== undefined) data.homeOrder = Math.max(0, parseInt(body.homeOrder, 10) || 0);
  if (body.order !== undefined && String(body.order).trim() !== "")
    data.order = Math.max(1, parseInt(body.order, 10) || 1);
  if (has("isActive")) data.isActive = body.isActive !== false;

  return { data };
}
