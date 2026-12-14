import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "@/lib/cors";
import { isAdminRequest } from "@/lib/auth";
import { getActingUser } from "@/lib/staffAccess";
import { canAccessPath } from "@/lib/permissions";
import { parseEventBody } from "@/lib/events";

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

const bad = (error: string, status = 400) =>
  NextResponse.json({ success: false, error }, { status, headers: corsHeaders });

/** GET /api/events/<id or slug> — one event (the website's /events/<slug> page). */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const key = decodeURIComponent(id);
  const isAdmin = await isAdminRequest();

  try {
    const event = await prisma.event.findFirst({
      where: { OR: [{ slug: key }, { id: key }], ...(isAdmin ? {} : { isActive: true }) },
    });
    if (!event) return bad("Event not found.", 404);
    return NextResponse.json({ success: true, data: event }, { headers: corsHeaders });
  } catch (err) {
    console.error("Failed to load event:", err);
    return bad("Could not load the event from the database.", 500);
  }
}

async function authorize(action: string) {
  const actor = await getActingUser();
  if (!actor) return bad("Unauthorized", 401);
  if (!canAccessPath(actor.access, "/api/events"))
    return bad(`You do not have permission to ${action} events.`, 403);
  return null;
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await authorize("edit");
  if (denied) return denied;

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = parseEventBody(body, true);
  if ("error" in parsed) return bad(parsed.error);

  try {
    const updated = await prisma.event.update({ where: { id }, data: parsed.data as any });
    return NextResponse.json(
      { success: true, data: updated, message: "Event updated successfully." },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    if (err?.code === "P2025") return bad("Event not found.", 404);
    if (err?.code === "P2002")
      return bad("Another event already uses this page address (slug).", 409);
    console.error("Failed to update event:", err);
    return bad("Could not update the event. Please try again.", 500);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await authorize("delete");
  if (denied) return denied;

  const { id } = await context.params;
  try {
    await prisma.event.delete({ where: { id } });
    return NextResponse.json(
      { success: true, message: "Event deleted successfully." },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    if (err?.code === "P2025") return bad("Event not found.", 404);
    console.error("Failed to delete event:", err);
    return bad("Could not delete the event. Please try again.", 500);
  }
}
