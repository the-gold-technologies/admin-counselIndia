---
name: admission-flow-plan
description: IMPORTANT — agreed plan (2026-12-16) to rebuild the admission flow in the new admin so it mirrors the live old admin (lead → order → application form → learner → kit → batch)
metadata:
  node_type: memory
  type: project
  originSessionId: b691d85d-6721-4ae9-8be4-0cb7427be533
  modified: 2026-12-16T09:33:40.387Z
---

**IMPORTANT.** User asked on 2026-12-16 to keep this plan as the reference for admission work. Nothing built yet.

**How the live old admin (admin.counselindia.com) works** (read-only inspection, 2026-12-16):

- Lead: `ContentManagement/course_leads` (RM + CSM, status, "Create A Booking"); newest lead Jan 2025.
- Order: `/learner-onboarding` "Course Purchase List" — empty for all dates; its search calls `http://localhost/api/...` (broken). `course_booking` returns 500.
- Learner: `Main-Masters/learner` — still receiving records (newest 14 Dec 2026), read-only detail + PDF download. Fields: name, mobile, email, DOB, age, academic counsellor, gender, marital status, nationality, Aadhaar, PAN, category, father/mother name+mobile+email, documents (prod-s3.counselindia.com/learner/<name>/), permanent + correspondence address, course expectations, education (10th, 12th, Diploma, Graduation). No fee/payment/batch. Course arrives as slugs → filled via a separate application form whose URL is unknown (asked user to get it from admissions team).
- Payment actually happens on a Razorpay payment page outside both systems.

**Exact status names to reuse:**

- Order: Pending Confirmation, Registered, Admission Confirmed, Cancelled, Refunded
- Form: Pending Application Form, Application Form Filled
- Welcome kit (degree programs only): Kit In-progress, Kit Dispatched
- Batch: Batch Assigned, Learner Notified

**Target flow in new admin:**

1. Course Leads (exists) → auto-move to Enrolled when a paid order matches by email/phone.
2. New `CourseOrder` table + Course Purchase List page (filters: course, dates, 4 statuses). Created by Razorpay `payment.captured` webhook (refund webhook → Refunded) or by reworked "Create A Booking" in `src/components/course-leads/CreateBookingModal.tsx` (currently writes an Admission with fake defaults ₹14,999/Paid/Weekend Batch 24 — change to create a Pending Confirmation order). Map Razorpay course names → courses; flag unmatched.
3. "Release form" on order → private tokenized link (7-day expiry, single submit, copy for WhatsApp) → public form on website `/admission-form/<token>` with all old learner fields incl. mother's details + father's email; documents to Cloudinary as private, admin-only.
4. Submit creates learner/Admission linked to order → admin verifies docs → Admission Confirmed → kit → batch (batch as text field for now).

**Build order:** (1) strip fake data from 1,978 imported learners (₹24,999/Paid/Batch Oct-2026 → "Legacy import"; remove fake Aadhaar, "Devdas Shetty", default counsellor, sample fallback) → (2) CourseOrder + purchase list + booking rework → (3) application form + uploads + new fields → (4) Razorpay webhook → (5) replace deactivated `counselindiapayment` link in 11 places on website.

**Open questions for user:** Razorpay dashboard access + webhook secret (verify payment-page fields arrive with a test payment); form link via manual WhatsApp or automated email; batch as text vs rebuilding old Batch Management.

**Security note:** the new admin's `.env` admin password equals the live production superadmin password — user was told to change it; never reuse it as a default or write it anywhere.

**How to apply:** follow this flow and status wording exactly when touching admissions, orders, course leads, or learner onboarding; step 1 can start without any answers.
