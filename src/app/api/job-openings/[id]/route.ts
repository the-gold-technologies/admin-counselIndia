import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "@/lib/cors";
import { getActingUser } from "@/lib/staffAccess";
import { canAccessPath } from "@/lib/permissions";
import { cleanApplyUrl, slugify } from "@/lib/jobOpenings";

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
  if (!canAccessPath(actor.access, "/api/job-openings")) {
    return NextResponse.json(
      { success: false, error: `You do not have permission to ${action} job openings.` },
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

  if (body.title !== undefined) {
    const title = String(body.title).trim();
    if (!title) return bad("Job title is required.");
    data.title = title;
  }
  if (body.slug !== undefined) {
    const slug = slugify(String(body.slug));
    if (!slug) return bad("Slug cannot be empty.");
    data.slug = slug;
  }
  if (body.summary !== undefined) {
    const summary = String(body.summary).trim();
    if (!summary) return bad("Short summary is required.");
    data.summary = summary;
  }
  if (body.description !== undefined) {
    const description = String(body.description).trim();
    if (!description) return bad("Full job description is required.");
    data.description = description;
  }
  if (body.applyUrl !== undefined) {
    const applyUrl = cleanApplyUrl(body.applyUrl);
    if (!applyUrl) return bad("A valid Apply link (https://... or mailto:...) is required.");
    data.applyUrl = applyUrl;
  }
  if (body.order !== undefined) data.order = Math.max(1, parseInt(body.order, 10) || 1);
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);

  try {
    const updated = await prisma.jobOpening.update({ where: { id }, data });
    return NextResponse.json(
      { success: true, data: updated, message: "Job opening updated successfully." },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    if (err?.code === "P2025") return bad("Job opening not found.", 404);
    if (err?.code === "P2002") return bad("Another job opening already uses this slug.", 409);
    console.error("Failed to update job opening:", err);
    return bad("Could not update the job opening. Please try again.", 500);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await authorize("delete");
  if (denied) return denied;

  const { id } = await context.params;
  try {
    await prisma.jobOpening.delete({ where: { id } });
    return NextResponse.json(
      { success: true, message: "Job opening deleted successfully." },
      { headers: corsHeaders }
    );
  } catch (err: any) {
    if (err?.code === "P2025") return bad("Job opening not found.", 404);
    console.error("Failed to delete job opening:", err);
    return bad("Could not delete the job opening. Please try again.", 500);
  }
}
