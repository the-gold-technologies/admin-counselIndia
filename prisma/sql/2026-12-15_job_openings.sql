-- =============================================================================
-- 2026-12-15 — Job openings managed from the admin panel (Admin → Job Openings)
--
-- Creates the "JobOpening" table behind the website's /career page. The 10 existing
-- openings live in prisma/job-openings-data.json and are loaded into this table
-- automatically the first time /api/job-openings is called while the table is empty
-- (or with `npm run seed`).
--
-- Safe to run more than once: every statement uses IF NOT EXISTS.
--
-- Run (together with deploying the new website + admin builds):
--   npm run db:migrate
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS "JobOpening" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "applyUrl" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobOpening_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "JobOpening_slug_key" ON "JobOpening"("slug");
CREATE INDEX IF NOT EXISTS "JobOpening_isActive_order_idx" ON "JobOpening"("isActive", "order");

COMMIT;
