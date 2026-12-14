-- =============================================================================
-- 2026-12-14 — Ebooks managed from the admin panel (Admin → Ebooks)
--
-- Creates the "Ebook" table behind the website's /ebook page. The 56 existing e-books
-- live in prisma/ebooks-data.json and are loaded into this table automatically the first
-- time /api/ebooks is called while the table is empty (or with `npm run seed`).
--
-- Safe to run more than once: every statement uses IF NOT EXISTS.
--
-- Run (together with deploying the new website + admin builds):
--   npm run db:migrate          (runs every pending file in prisma/sql/, each only once)
-- or only this file:
--   npx prisma db execute --file prisma/sql/2026-12-14_ebooks.sql --schema prisma/schema.prisma
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS "Ebook" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "downloadUrl" TEXT NOT NULL,
    "category" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ebook_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Ebook_slug_key" ON "Ebook"("slug");
CREATE INDEX IF NOT EXISTS "Ebook_isActive_order_idx" ON "Ebook"("isActive", "order");

COMMIT;
