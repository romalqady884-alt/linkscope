import { prisma } from "@/lib/prisma";
import { handler, ok, requireUser } from "@/lib/api";
import { buildDailySeries, countBy, percentChange, rangeStart, rangeToDays, uniqueVisitors } from "@/lib/analytics";

// GET /api/analytics/overview?range=7d|30d|90d
// One call that feeds the dashboard: totals, change vs the previous period, the
// daily chart, top links and the device / referrer breakdown.
export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  const url = new URL(req.url);
  const days = rangeToDays(url.searchParams.get("range"));
  const since = rangeStart(days);
  const previousSince = new Date(since.getTime() - days * 24 * 60 * 60 * 1000);

  const [linkIds, totalLinks, totalCollections, healthy, broken] = await Promise.all([
    prisma.link.findMany({ where: { userId: user.id }, select: { id: true } }),
    prisma.link.count({ where: { userId: user.id } }),
    prisma.collection.count({ where: { userId: user.id } }),
    prisma.link.count({ where: { userId: user.id, status: "HEALTHY" } }),
    prisma.link.count({ where: { userId: user.id, status: "BROKEN" } }),
  ]);
  const ids = linkIds.map((l) => l.id);

  const [clicks, previousClicks, topLinks, activity] = await Promise.all([
    prisma.click.findMany({
      where: { linkId: { in: ids }, clickedAt: { gte: since } },
      orderBy: { clickedAt: "desc" },
    }),
    prisma.click.count({ where: { linkId: { in: ids }, clickedAt: { gte: previousSince, lt: since } } }),
    prisma.link.findMany({
      where: { userId: user.id },
      orderBy: { clickCount: "desc" },
      take: 5,
      select: { id: true, slug: true, title: true, url: true, clickCount: true, status: true },
    }),
    prisma.activityLog.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);

  return ok({
    range: `${days}d`,
    totals: {
      links: totalLinks,
      collections: totalCollections,
      clicks: clicks.length,
      previousClicks,
      change: percentChange(clicks.length, previousClicks),
      uniqueVisitors: uniqueVisitors(clicks),
      healthy,
      broken,
    },
    daily: buildDailySeries(clicks, days),
    devices: countBy(clicks, (c) => c.device),
    referrers: countBy(clicks, (c) => c.referrer ?? "direct"),
    countries: countBy(clicks, (c) => c.country),
    topLinks,
    activity: activity.map((a) => ({
      id: a.id,
      action: a.action,
      entityType: a.entityType,
      createdAt: a.createdAt.toISOString(),
    })),
  });
});
