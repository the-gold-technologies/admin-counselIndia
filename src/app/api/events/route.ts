import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "@/lib/cors";
import { isAdminRequest } from "@/lib/auth";
import { getActingUser } from "@/lib/staffAccess";
import { canAccessPath } from "@/lib/permissions";
import { slugify } from "@/lib/ebooks";
import { parseEventBody } from "@/lib/events";

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

/**
 * GET /api/events            all events (website: only active ones), in list order
 * GET /api/events?home=1     only the ones picked for the home page slider, in slider order
 * GET /api/events?search=x   name / date / address contains x
 */
export async function GET(request: Request) {
  const isAdmin = await isAdminRequest();
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const homeOnly = searchParams.get("home") === "1";

  try {
    const items = await prisma.event.findMany({
      where: {
        ...(isAdmin ? {} : { isActive: true }),
        ...(homeOnly ? { showOnHome: true, isActive: true } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { date: { contains: search, mode: "insensitive" } },
                { address: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: homeOnly
        ? [{ homeOrder: "asc" }, { order: "asc" }]
        : [{ order: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json(
      { success: true, count: items.length, data: items },
      { headers: corsHeaders }
    );
  } catch (err) {
    console.error("Failed to load events:", err);
    return NextResponse.json(
      { success: false, error: "Could not load events from the database." },
      { status: 500, headers: corsHeaders }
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
  if (!canAccessPath(actor.access, "/api/events")) {
    return NextResponse.json(
      { success: false, error: "You do not have permission to manage events." },
      { status: 403, headers: corsHeaders }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = parseEventBody(body, false);
  if ("error" in parsed) {
    return NextResponse.json(
      { success: false, error: parsed.error },
      { status: 400, headers: corsHeaders }
    );
  }
  const data = parsed.data;

  try {
    // Unique slug (the page address /events/<slug>): name-based, with -2, -3... when taken
    const base = (data.slug as string) || slugify(data.name as string) || "event";
    let slug = base;
    for (let i = 2; await prisma.event.findUnique({ where: { slug } }); i++) slug = `${base}-${i}`;

    if (data.order === undefined) {
      const last = await prisma.event.aggregate({ _max: { order: true } });
      data.order = (last._max.order ?? 0) + 1;
    }

    const created = await prisma.event.create({ data: { ...data, slug } as any });
    return NextResponse.json(
      { success: true, data: created, message: "Event added successfully." },
      { headers: corsHeaders }
    );
  } catch (err) {
    console.error("Failed to create event:", err);
    return NextResponse.json(
      { success: false, error: "Could not save the event. Please try again." },
      { status: 500, headers: corsHeaders }
    );
  }
}
