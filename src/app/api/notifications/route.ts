import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, getSessionAccess } from "@/lib/auth";
import { canAccessSection } from "@/lib/permissions";
import { COURSE_LEADS_FEED, LEAD_FEEDS, LEAD_FEED_BY_KEY } from "@/lib/leadFeeds";

export const dynamic = "force-dynamic";

const RECENT_LIMIT = 10;

async function currentUser() {
  const auth = await getSessionAccess((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!auth) return null;
  const feeds = LEAD_FEEDS.filter((f) => canAccessSection(auth.access, f.section));
  return { userId: auth.session.id, feeds };
}

/**
 * Unseen leads for the logged-in admin, only for the lists their role can open:
 *   counts: { [feed]: number }, total, recent: newest unseen leads across all lists.
 * The first time a list is checked for an admin it starts from "now", so leads that were
 * already there are never flagged as new.
 */
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { userId, feeds } = user;
    if (!feeds.length) return NextResponse.json({ counts: {}, total: 0, recent: [] });

    await prisma.leadSeen.createMany({
      data: feeds.map((f) => ({ userId, feed: f.key })),
      skipDuplicates: true,
    });
    const seenRows = await prisma.leadSeen.findMany({
      where: { userId, feed: { in: feeds.map((f) => f.key) } },
    });
    const seenAt = new Map(seenRows.map((r) => [r.feed, r.seenAt]));

    const inquiryFeeds = feeds.filter((f) => f.key !== COURSE_LEADS_FEED);
    const courseSeenAt = seenAt.get(COURSE_LEADS_FEED);
    const inquiryWhere = inquiryFeeds.length
      ? {
          OR: inquiryFeeds.map((f) => ({
            category: f.key,
            createdAt: { gt: seenAt.get(f.key) ?? new Date() },
          })),
        }
      : null;

    const [inquiryCounts, inquiryRecent, courseCount, courseRecent] = await Promise.all([
      inquiryWhere
        ? prisma.inquiryLead.groupBy({
            by: ["category"],
            where: inquiryWhere,
            _count: { _all: true },
          })
        : [],
      inquiryWhere
        ? prisma.inquiryLead.findMany({
            where: inquiryWhere,
            orderBy: { createdAt: "desc" },
            take: RECENT_LIMIT,
            select: {
              id: true,
              name: true,
              email: true,
              mobile: true,
              category: true,
              courseName: true,
              createdAt: true,
            },
          })
        : [],
      courseSeenAt ? prisma.courseLead.count({ where: { createdAt: { gt: courseSeenAt } } }) : 0,
      courseSeenAt
        ? prisma.courseLead.findMany({
            where: { createdAt: { gt: courseSeenAt } },
            orderBy: { createdAt: "desc" },
            take: RECENT_LIMIT,
            select: {
              id: true,
              name: true,
              email: true,
              mobile: true,
              courseName: true,
              createdAt: true,
            },
          })
        : [],
    ]);

    const counts: Record<string, number> = {};
    for (const row of inquiryCounts) counts[row.category] = row._count._all;
    if (courseCount) counts[COURSE_LEADS_FEED] = courseCount;
    const total = Object.values(counts).reduce((a, b) => a + b, 0);

    const recent = [
      ...inquiryRecent.map((l) => ({ ...l, feed: l.category })),
      ...courseRecent.map((l) => ({ ...l, feed: COURSE_LEADS_FEED })),
    ]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, RECENT_LIMIT)
      .map((l) => {
        const feed = LEAD_FEED_BY_KEY.get(l.feed)!;
        return {
          id: l.id,
          name: l.name || l.email || l.mobile || "Unknown",
          detail: l.courseName || null,
          feed: feed.key,
          feedLabel: feed.label,
          href: feed.href,
          createdAt: l.createdAt.toISOString(),
        };
      });

    return NextResponse.json({ counts, total, recent });
  } catch (error) {
    console.error("[notifications] GET failed:", error);
    return NextResponse.json({ error: "Failed to load notifications" }, { status: 500 });
  }
}

/** Mark lists as seen: body { feed: "contact-us" } or { all: true }. */
export async function POST(request: Request) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const keys =
      body?.all === true
        ? user.feeds.map((f) => f.key)
        : user.feeds.filter((f) => f.key === body?.feed).map((f) => f.key);
    if (!keys.length) return NextResponse.json({ success: true });

    const now = new Date();
    await prisma.$transaction(
      keys.map((feed) =>
        prisma.leadSeen.upsert({
          where: { userId_feed: { userId: user.userId, feed } },
          create: { userId: user.userId, feed, seenAt: now },
          update: { seenAt: now },
        })
      )
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[notifications] POST failed:", error);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}
