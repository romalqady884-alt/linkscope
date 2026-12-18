import { prisma } from "@/lib/prisma";
import { handler, ok, requireAdmin } from "@/lib/api";
import { buildDailySeries, rangeStart } from "@/lib/analytics";

// GET /api/admin/overview — platform-wide numbers for the admin dashboard.
export const GET = handler(async (req: Request) => {
  await requireAdmin(req);

  const since = rangeStart(14);
  const [users, links, clicks, openReports, newUsers, allClicks, topLinks, activity, brokenLinks] =
    await Promise.all([
      prisma.user.count(),
      prisma.link.count(),
      prisma.click.count(),
      prisma.report.count({ where: { status: "OPEN" } }),
      prisma.user.count({ where: { createdAt: { gte: since } } }),
      prisma.click.findMany({ where: { clickedAt: { gte: since } }, select: { clickedAt: true } }),
      prisma.link.findMany({
        orderBy: { clickCount: "desc" },
        take: 5,
        select: { id: true, slug: true, title: true, clickCount: true, user: { select: { email: true } } },
      }),
      prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
      prisma.link.count({ where: { status: "BROKEN" } }),
    ]);

  return ok({
    totals: { users, links, clicks, openReports, newUsers, brokenLinks },
    daily: buildDailySeries(allClicks, 14),
    topLinks,
    activity: activity.map((a) => ({
      id: a.id,
      actorEmail: a.actorEmail,
      action: a.action,
      entityType: a.entityType,
      createdAt: a.createdAt.toISOString(),
    })),
  });
});
