-- =============================================================================
-- 2026-12-17 — Lead notifications: remember when each admin last opened each lead list
--
-- Powers the bell dropdown and the unseen-lead badges in the sidebar. One row per admin
-- per list ("feed" = InquiryLead.category, or "course-leads"). Leads created after
-- "seenAt" count as unseen. Rows are created automatically the first time an admin's
-- counts are loaded, starting from that moment, so existing leads are not flagged as new.
--
-- Safe to run more than once: every statement uses IF NOT EXISTS.
--
-- Run (together with deploying the new admin build):
--   npm run db:migrate
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS "LeadSeen" (
  "userId" TEXT NOT NULL,
  "feed"   TEXT NOT NULL,
  "seenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LeadSeen_pkey" PRIMARY KEY ("userId", "feed"),
  CONSTRAINT "LeadSeen_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

COMMIT;
