import { prisma } from "@/lib/prisma";
import { handler, ok, requireUser, ApiError } from "@/lib/api";
import { buildDailySeries, countBy, rangeStart, rangeToDays, uniqueVisitors } from "@/lib/analytics";

type Context = { params: Promise<{ id: string }> };

// GET /api/links/:id/analytics?range=7d|30d|90d
export const GET = handler(async (req: Request, ctx: Context) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;

  const link = await prisma.link.findFirst({ where: { id, userId: user.id }, select: { id: true, slug: true } });
  if (!link) throw new ApiError("Link not found", 404);

  const url = new URL(req.url);
  const days = rangeToDays(url.searchParams.get("range"));
  const since = rangeStart(days);

  const clicks = await prisma.click.findMany({
    where: { linkId: id, clickedAt: { gte: since } },
    orderBy: { clickedAt: "desc" },
  });

  const health = await prisma.healthCheck.findMany({
    where: { linkId: id },
    orderBy: { checkedAt: "desc" },
    take: 10,
  });

  return ok({
    range: `${days}d`,
    totalClicks: clicks.length,
    humanClicks: clicks.filter((c) => !c.isBot).length,
    botClicks: clicks.filter((c) => c.isBot).length,
    uniqueVisitors: uniqueVisitors(clicks),
    daily: buildDailySeries(clicks, days),
    devices: countBy(clicks, (c) => c.device),
    referrers: countBy(clicks, (c) => c.referrer),
    countries: countBy(clicks, (c) => c.country),
    recentClicks: clicks.slice(0, 10).map((c) => ({
      clickedAt: c.clickedAt.toISOString(),
      device: c.device,
      referrer: c.referrer,
      country: c.country,
      isBot: c.isBot,
    })),
    health: health.map((h) => ({
      checkedAt: h.checkedAt.toISOString(),
      ok: h.ok,
      statusCode: h.statusCode,
      responseTimeMs: h.responseTimeMs,
      error: h.error,
    })),
  });
});
