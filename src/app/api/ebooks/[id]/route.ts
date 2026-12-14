import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "@/lib/cors";
import { getActingUser } from "@/lib/staffAccess";
import { canAccessPath } from "@/lib/permissions";
import { cleanAssetUrl, isPdfUrl, slugify } from "@/lib/ebooks";

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

async function authorize(action: string) {
  const actor = await getActingUser();
  if (!actor) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401, headers: corsHeaders }
    );
  }
  if (!canAccessPath(actor.access, "/api/ebooks")) {
    return NextResponse.json(
      { success: false, error: `You do not have permission to ${action} ebooks.` },
      { status: 403, headers: corsHeaders }
    );
  }
  return null;
}

const bad = (error: string, status = 400) =>
  NextResponse.json({ success: false, error }, { status, headers: corsHeaders });

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await authorize("edit");
  if (denied) return denied;

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const data: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) return bad("Ebook name is required.");
    data.name = name;
  }
  if (body.slug !== undefined) {
    const slug = slugify(String(body.slug));
    if (!slug) return bad("Slug cannot be empty.");
    data.slug = slug;
  }
  if (body.image !== undefined) {
    const image = cleanAssetUrl(body.image);
    if (!image) return bad("Cover image is required.");
    data.image = image;
  }
  if (body.downloadUrl !== undefined) {
    const url = cleanAssetUrl(body.downloadUrl);
    if (!url || !isPdfUrl(url)) return bad("A PDF file (.pdf) is required.");
    data.downloadUrl = url;
  }
  if (body.category !== undefined)
    data.category = body.category ? String(body.category).trim() : null;
  if (body.order !== undefined) data.order = Math.max(1, parseInt(body.order, 10) || 1);
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);

  try {
    const updated = await prisma.ebook.update({ where: { id }, data });
    return NextResponse.json(
      { success: true, data: updated, message: "Ebook updated successfully." },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    if (err?.code === "P2025") return bad("Ebook not found.", 404);
    if (err?.code === "P2002") return bad("Another ebook already uses this slug.", 409);
    console.error("Failed to update ebook:", err);
    return bad("Could not update the ebook. Please try again.", 500);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await authorize("delete");
  if (denied) return denied;

  const { id } = await context.params;
  try {
    await prisma.ebook.delete({ where: { id } });
    return NextResponse.json(
      { success: true, message: "Ebook deleted successfully." },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    if (err?.code === "P2025") return bad("Ebook not found.", 404);
    console.error("Failed to delete ebook:", err);
    return bad("Could not delete the ebook. Please try again.", 500);
  }
}
