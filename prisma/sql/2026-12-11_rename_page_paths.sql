-- =============================================================================
-- 2026-12-11 — Website pages renamed to the URLs Google has indexed
--
--   /faqs                  → /faq
--   /events                → /event            (event detail pages stay at /events/<name>)
--   /newsletter            → /newsLetter
--   /terms-and-conditions  → /terms-condition
--
-- Moves each page's saved SEO (Admin → Page SEO) to its new path.
--
-- Safe to run more than once:
--   * Only renames a row when the new path has no SEO yet, so nothing is overwritten.
--   * A leftover row on an old path (e.g. re-added by an older file) is removed once the
--     new path has its SEO; the old URLs redirect, so those rows are never used.
--   * One transaction — either everything is applied or nothing is.
--
-- Run (together with deploying the new website + admin builds):
--   npm run db:migrate          (runs every pending file in prisma/sql/, each only once)
-- or only this file:
--   npx prisma db execute --file prisma/sql/2026-12-11_rename_page_paths.sql --schema prisma/schema.prisma
-- =============================================================================

BEGIN;

UPDATE "PageSeo" AS p
SET "path" = m.new_path, "updatedAt" = NOW()
FROM (VALUES
  ('/faqs',                 '/faq'),
  ('/events',               '/event'),
  ('/newsletter',           '/newsLetter'),
  ('/terms-and-conditions', '/terms-condition')
) AS m(old_path, new_path)
WHERE p."path" = m.old_path
  AND NOT EXISTS (SELECT 1 FROM "PageSeo" x WHERE x."path" = m.new_path);

DELETE FROM "PageSeo" AS p
USING (VALUES
  ('/faqs',                 '/faq'),
  ('/events',               '/event'),
  ('/newsletter',           '/newsLetter'),
  ('/terms-and-conditions', '/terms-condition')
) AS m(old_path, new_path)
WHERE p."path" = m.old_path
  AND EXISTS (SELECT 1 FROM "PageSeo" x WHERE x."path" = m.new_path);

COMMIT;
