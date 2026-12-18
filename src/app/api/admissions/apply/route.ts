// POST /api/admissions/apply — public: the website admission form (/admissionformcommon).
// Takes multipart form data, checks it, stores the documents on the media server and
// creates an Admission with status "Pending" for the team to review in Admissions.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders } from "@/lib/cors";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import { saveUploadedFile } from "@/lib/mediaStorage";

const MAX_FILE = 2 * 1024 * 1024; // 2 MB per file, same as the old form

const NAME = /^[A-Za-z ]{1,150}$/;
const RULES: Record<string, RegExp> = {
  first_name: NAME,
  last_name: NAME,
  fathers_name: NAME,
  mothers_name: NAME,
  applicant_name: NAME,
  parent_name: NAME,
  user_email: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
  user_phone: /^[6-9]\d{9}$/,
  user_aadhar_number: /^\d{12}$/,
  permanent_pincode: /^\d{6}$/,
};
const REQUIRED = [
  ...Object.keys(RULES),
  "course_refer",
  "course_name",
  "user_dob",
  "user_gender",
  "occupation",
  "nationality",
  "category",
  "academic_counselor_name",
  "permanent_address1",
  "permanent_district",
  "formCountry",
  "preference1",
  "preference2",
  "preference3",
  "preference4",
  "preference5",
  "preference6",
  "declaration",
  "declaration_date",
  "same_address2",
];

// form field → key in the stored documents JSON
const FILES: Record<string, string> = {
  passport_photo: "passportPhoto",
  aadhar_card: "aadharCard",
  grad_marksheet: "graduationMarksheet",
  diplomamarksheet: "diplomaOr12thMarksheet",
  ten_marksheet: "tenthMarksheet",
  signature: "signature",
};
const REQUIRED_FILES = ["passport_photo", "aadhar_card", "diplomamarksheet", "signature"];

const fail = (error: string, status = 422) =>
  NextResponse.json({ success: false, error }, { status, headers: corsHeaders });

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(request: Request) {
  const limit = rateLimit(`admission-apply:${getClientIp(request)}`, 5, 10 * 60 * 1000);
  if (!limit.allowed)
    return fail("Too many attempts. Please wait a few minutes and try again.", 429);

  let f: FormData;
  try {
    f = await request.formData();
  } catch {
    return fail("The form could not be read. Please try again.", 400);
  }
  const val = (k: string) => String(f.get(k) ?? "").trim();
  const label = (k: string) => k.replace(/_/g, " ");

  for (const k of REQUIRED) if (!val(k)) return fail(`Please fill in ${label(k)}.`);
  for (const [k, re] of Object.entries(RULES)) {
    if (!re.test(val(k))) return fail(`Please check ${label(k)}: it is not valid.`);
  }
  if (val("user_email").length > 60) return fail("Email must be at most 60 characters.");

  const files: [string, File][] = [];
  for (const k of Object.keys(FILES)) {
    const v = f.get(k);
    const file = v instanceof File && v.size > 0 ? v : null;
    if (!file) {
      if (REQUIRED_FILES.includes(k)) return fail(`Please upload ${label(k)}.`);
      continue;
    }
    if (file.size > MAX_FILE || !file.type.startsWith("image/")) {
      return fail(`${label(k)} must be an image under 2 MB.`);
    }
    files.push([k, file]);
  }

  try {
    const documents: Record<string, string> = {};
    for (const [k, file] of files) {
      documents[FILES[k]] = (await saveUploadedFile(file, "admissions")).url;
    }

    const age = parseInt(val("user_age"), 10);
    const preferences = [1, 2, 3, 4, 5, 6].map((n) => val(`preference${n}`).trim());
    const address = [val("permanent_address1"), val("permanent_address2")]
      .filter(Boolean)
      .join(", ");

    const created = await prisma.admission.create({
      data: {
        name: `${val("first_name")} ${val("last_name")}`,
        email: val("user_email").toLowerCase(),
        mobile: val("user_phone"),
        courseName: val("course_name"),
        courseSlug: val("course_refer"),
        status: "Pending",
        source: "Website Admission Form",
        academicCounselor: val("academic_counselor_name"),
        feeAmount: null,
        paymentStatus: "Pending",
        batchName: null,
        dob: val("user_dob"),
        age: Number.isFinite(age) && age > 0 && age < 120 ? age : null,
        gender: val("user_gender"),
        nationality: val("nationality"),
        aadharNumber: val("user_aadhar_number"),
        category: val("category"),
        occupation: val("occupation"),
        fatherName: val("fathers_name"),
        motherName: val("mothers_name"),
        permanentAddress: address,
        district: val("permanent_district"),
        city: val("permanent_district"),
        pincode: val("permanent_pincode"),
        countryCode: val("formCountry"),
        courseExpectations: JSON.stringify(preferences),
        educationHistory: JSON.stringify([]),
        documents: JSON.stringify(documents),
      },
    });

    return NextResponse.json({ success: true, id: created.id }, { headers: corsHeaders });
  } catch (error: any) {
    console.error("[Admission apply] Failed:", error);
    return fail("We couldn't save your application. Please try again in a few minutes.", 500);
  }
}
