import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "@/lib/cors";
import { isAdminRequest } from "@/lib/auth";
import { getActingUser } from "@/lib/staffAccess";
import { canAccessPath } from "@/lib/permissions";
import { cleanAssetUrl, isPdfUrl, readEbookSeed, slugify } from "@/lib/ebooks";

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

/** Loads prisma/ebooks-data.json into the table the first time it is empty. */
async function seedIfEmpty() {
  if ((await prisma.ebook.count()) > 0) return;
  const items = readEbookSeed();
  if (!items.length) return;
  await prisma.ebook.createMany({
    data: items.map((item, idx) => ({
      name: item.name,
      slug: item.slug,
      image: item.image,
      downloadUrl: item.downloadUrl,
      category: item.category || null,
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
    const items = await prisma.ebook.findMany({
      where: {
        ...(isAdmin ? {} : { isActive: true }),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { category: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json(
      { success: true, count: items.length, data: items },
      { headers: corsHeaders }
    );
  } catch (dbErr) {
    // The website keeps showing the e-books from the JSON file while the database is down.
    console.warn("DB unreachable, serving ebooks from ebooks-data.json:", dbErr);
    const q = search.toLowerCase();
    const items = readEbookSeed()
      .map((item, idx) => ({ id: `seed-ebook-${idx + 1}`, ...item }))
      .filter((item) => isAdmin || item.isActive !== false)
      .filter((item) => !q || item.name.toLowerCase().includes(q));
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
  if (!canAccessPath(actor.access, "/api/ebooks")) {
    return NextResponse.json(
      { success: false, error: "You do not have permission to manage ebooks." },
      { status: 403, headers: corsHeaders }
    );
  }

  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const image = cleanAssetUrl(body.image);
  const downloadUrl = cleanAssetUrl(body.downloadUrl);
  const category = body.category ? String(body.category).trim() : null;
  const isActive = body.isActive !== false;

  const error = !name
    ? "Ebook name is required."
    : !image
      ? "Cover image is required."
      : !downloadUrl || !isPdfUrl(downloadUrl)
        ? "A PDF file (.pdf) is required."
        : null;
  if (error) {
    return NextResponse.json({ success: false, error }, { status: 400, headers: corsHeaders });
  }

  try {
    // Unique slug: name-based, with -2, -3... when taken
    const base = slugify(String(body.slug || "").trim() || name) || "ebook";
    let slug = base;
    for (let i = 2; await prisma.ebook.findUnique({ where: { slug } }); i++) slug = `${base}-${i}`;

    let order = parseInt(body.order, 10);
    if (!Number.isFinite(order) || order < 1) {
      const last = await prisma.ebook.aggregate({ _max: { order: true } });
      order = (last._max.order ?? 0) + 1;
    }

    const created = await prisma.ebook.create({
      data: { name, slug, image: image!, downloadUrl: downloadUrl!, category, order, isActive },
    });
    return NextResponse.json(
      { success: true, data: created, message: "Ebook added successfully." },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    console.error("Failed to create ebook:", err);
    return NextResponse.json(
      { success: false, error: "Could not save the ebook. Please try again." },
      { status: 500, headers: corsHeaders }
    );
  }
}
