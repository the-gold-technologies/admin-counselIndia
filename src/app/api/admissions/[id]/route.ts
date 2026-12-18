import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { INITIAL_ADMISSIONS } from "@/lib/initialData";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    let admission: any = null;
    try {
      admission = await prisma.admission.findUnique({
        where: { id },
      });
    } catch (dbErr) {
      console.warn("DB query failed, falling back to initial data:", dbErr);
    }

    if (!admission) {
      // Find by id or sNo in initial data
      admission = INITIAL_ADMISSIONS.find((a) => a.id === id || String(a.sNo) === id);
    }

    if (!admission) {
      return NextResponse.json({ success: false, error: "Learner not found" }, { status: 404 });
    }

    // Normalize JSON fields
    let courseExpectations = [];
    try {
      courseExpectations =
        typeof admission.courseExpectations === "string"
          ? JSON.parse(admission.courseExpectations)
          : admission.courseExpectations || [];
    } catch {
      courseExpectations = [admission.courseExpectations || "Upskilling & professional competence"];
    }

    let educationHistory = [];
    try {
      educationHistory =
        typeof admission.educationHistory === "string"
          ? JSON.parse(admission.educationHistory)
          : admission.educationHistory || [];
    } catch {
      educationHistory = [];
    }

    // If personalDetails or address are separate columns in Prisma vs nested in initialData
    // Empty values stay empty: the page shows "—" rather than made-up sample data.
    const personalDetails = admission.personalDetails || {
      dob: admission.dob || "",
      age: admission.age || "",
      gender: admission.gender || "",
      maritalStatus: admission.maritalStatus || "",
      nationality: admission.nationality || "",
      aadharNumber: admission.aadharNumber || "",
      panNumber: admission.panNumber || "",
      category: admission.category || "",
      occupation: admission.occupation || "",
      fatherName: admission.fatherName || "",
      fatherMobile: admission.fatherMobile || "",
      motherName: admission.motherName || "",
    };

    const address = admission.address || {
      permanent: admission.permanentAddress || "",
      correspondence: admission.correspondenceAddress || "",
      city: admission.city || "",
      district: admission.district || "",
      state: admission.state || "",
      pincode: admission.pincode || "",
      countryCode: admission.countryCode || "",
    };

    let documents: Record<string, string> = {};
    try {
      documents =
        typeof admission.documents === "string"
          ? JSON.parse(admission.documents)
          : admission.documents || {};
    } catch {
      documents = {};
    }

    const normalized = {
      ...admission,
      personalDetails,
      address,
      courseExpectations,
      educationHistory,
      documents,
    };

    return NextResponse.json({ success: true, data: normalized });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
