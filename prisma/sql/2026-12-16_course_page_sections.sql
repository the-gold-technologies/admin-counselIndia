-- =============================================================================
-- 2026-12-16 — Course page sections (scholarship, faculty, refer & earn, reviews,
-- FAQs, "Our Learners Work At") stored per course
--
-- The website's /course/[slug] page has components for these sections, but the Course
-- table had nowhere to keep their content, so they never showed. The content (copied
-- from the old site's course pages) is in prisma/courses-complete-data.json and is
-- loaded by `npm run seed`.
--
-- Safe to run more than once: every statement uses IF NOT EXISTS.
--
-- Run (together with deploying the new website + admin builds):
--   npm run db:migrate
-- =============================================================================

BEGIN;

ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "scholarship" JSONB;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "faculty" JSONB;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "referEarn" JSONB;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "reviews" JSONB;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "faqs" JSONB;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "learnersWorkAt" JSONB;

COMMIT;
