-- =============================================================================
-- 2026-12-18 — Website admission form (/admissionformcommon on the website)
--
-- New optional columns on "Admission" for what the website form collects that the table
-- did not have yet: mother's name, occupation, district, dial code, the uploaded documents
-- (JSON of file URLs) and where the row came from.
--
-- Safe to run more than once: every statement uses IF NOT EXISTS.
--
-- Run (together with deploying the new admin build):
--   npm run db:migrate
-- =============================================================================

BEGIN;

ALTER TABLE "Admission" ADD COLUMN IF NOT EXISTS "motherName"  TEXT;
ALTER TABLE "Admission" ADD COLUMN IF NOT EXISTS "occupation"  TEXT;
ALTER TABLE "Admission" ADD COLUMN IF NOT EXISTS "district"    TEXT;
ALTER TABLE "Admission" ADD COLUMN IF NOT EXISTS "countryCode" TEXT;
ALTER TABLE "Admission" ADD COLUMN IF NOT EXISTS "documents"   TEXT;
ALTER TABLE "Admission" ADD COLUMN IF NOT EXISTS "source"      TEXT;

COMMIT;
