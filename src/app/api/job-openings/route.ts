import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "@/lib/cors";
import { isAdminRequest } from "@/lib/auth";
import { getActingUser } from "@/lib/staffAccess";
import { canAccessPath } from "@/lib/permissions";
import { cleanApplyUrl, readJobOpeningSeed, slugify } from "@/lib/jobOpenings";

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

/** Loads prisma/job-openings-data.json into the table the first time it is empty. */
async function seedIfEmpty() {
  if ((await prisma.jobOpening.count()) > 0) return;
  const items = readJobOpeningSeed();
  if (!items.length) return;
  await prisma.jobOpening.createMany({
    data: items.map((item, idx) => ({
      title: item.title,
      slug: item.slug,
      summary: item.summary || "",
      description: item.description || "",
      applyUrl: item.applyUrl,
      order: item.order ?? idx + 1,
      isActive: item.isActive !== false,
    })),
    skipDuplicates: true,
  });
}

export async function GET(request: Request) {
  const isAdmin = await isAdminRequest();
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";

  try {
    await seedIfEmpty();
    const items = await prisma.jobOpening.findMany({
      where: {
        ...(isAdmin ? {} : { isActive: true }),
        ...(search ? { title: { contains: search, mode: "insensitive" } } : {}),
      },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json(
      { success: true, count: items.length, data: items },
      { headers: corsHeaders }
    );
  } catch (dbErr) {
    // The website keeps showing the openings from the JSON file while the database is down.
    console.warn("DB unreachable, serving job openings from job-openings-data.json:", dbErr);
    const q = search.toLowerCase();
    const items = readJobOpeningSeed()
      .map((item, idx) => ({ id: `seed-job-${idx + 1}`, ...item }))
      .filter((item) => isAdmin || item.isActive !== false)
      .filter((item) => !q || item.title.toLowerCase().includes(q));
    return NextResponse.json(
      { success: true, count: items.length, data: items },
      { headers: corsHeaders }
    );
  }
}

export async function POST(request: Request) {
  const actor = await getActingUser();
  if (!actor) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401, headers: corsHeaders }
    );
  }
  if (!canAccessPath(actor.access, "/api/job-openings")) {
    return NextResponse.json(
      { success: false, error: "You do not have permission to manage job openings." },
      { status: 403, headers: corsHeaders }
    );
  }

  const body = await request.json().catch(() => ({}));
  const title = String(body.title || "").trim();
  const summary = String(body.summary || "").trim();
  const description = String(body.description || "").trim();
  const applyUrl = cleanApplyUrl(body.applyUrl);
  const isActive = body.isActive !== false;

  const error = !title
    ? "Job title is required."
    : !summary
      ? "Short summary is required."
      : !description
        ? "Full job description is required."
        : !applyUrl
          ? "A valid Apply link (https://... or mailto:...) is required."
          : null;
  if (error) {
    return NextResponse.json({ success: false, error }, { status: 400, headers: corsHeaders });
  }

  try {
    // Unique slug: title-based, with -2, -3... when taken
    const base = slugify(String(body.slug || "").trim() || title) || "job";
    let slug = base;
    for (let i = 2; await prisma.jobOpening.findUnique({ where: { slug } }); i++) {
      slug = `${base}-${i}`;
    }

    let order = parseInt(body.order, 10);
    if (!Number.isFinite(order) || order < 1) {
      const last = await prisma.jobOpening.aggregate({ _max: { order: true } });
      order = (last._max.order ?? 0) + 1;
    }

    const created = await prisma.jobOpening.create({
      data: { title, slug, summary, description, applyUrl: applyUrl!, order, isActive },
    });
    return NextResponse.json(
      { success: true, data: created, message: "Job opening added successfully." },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    console.error("Failed to create job opening:", err);
    return NextResponse.json(
      { success: false, error: "Could not save the job opening. Please try again." },
      { status: 500, headers: corsHeaders }
    );
  }
}
