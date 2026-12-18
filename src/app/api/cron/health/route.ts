import { prisma } from "@/lib/prisma";
import { handler, ok, fail } from "@/lib/api";
import { checkLinkHealth } from "@/lib/health";

export const maxDuration = 60; // Vercel: allow up to 60s for the whole run

/**
 * GET /api/cron/health — background job that re-checks links.
 * Called by Vercel Cron (see vercel.json) once a day, or manually:
 *   curl -H "x-cron-secret: $CRON_SECRET" https://your-app.vercel.app/api/cron/health
 *
 * Picks the 25 links that have gone the longest without a check, checks them
 * three at a time, and records one row per check.
 */
export const GET = handler(async (req: Request) => {
  const secret = process.env.CRON_SECRET;
  const provided =
    req.headers.get("x-cron-secret") ?? req.headers.get("authorization")?.replace("Bearer ", "");

  if (!secret || provided !== secret) return fail("Unauthorized", 401);

  const staleBefore = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const links = await prisma.link.findMany({
    where: {
      isActive: true,
      OR: [{ lastCheckedAt: null }, { lastCheckedAt: { lt: staleBefore } }],
    },
    orderBy: { lastCheckedAt: "asc" },
    take: 25,
    select: { id: true, url: true },
  });

  let healthy = 0;
  let broken = 0;
  const changed: { id: string; status: string }[] = [];

  for (let i = 0; i < links.length; i += 3) {
    const batch = links.slice(i, i + 3);
    await Promise.all(
      batch.map(async (link) => {
        const result = await checkLinkHealth(link.url);
        if (result.status === "BROKEN") broken++;
        else healthy++;

        const previous = await prisma.link.findUnique({
          where: { id: link.id },
          select: { status: true },
        });

        await prisma.$transaction([
          prisma.link.update({
            where: { id: link.id },
            data: {
              status: result.status,
              lastStatusCode: result.statusCode,
              lastCheckedAt: new Date(),
              lastCheckError: result.error,
            },
          }),
          prisma.healthCheck.create({
            data: {
              linkId: link.id,
              ok: result.ok,
              statusCode: result.statusCode,
              responseTimeMs: result.responseTimeMs,
              error: result.error,
            },
          }),
        ]);

        // Alert only when the state actually changed, so we do not spam the log.
        if (previous && previous.status !== result.status) {
          changed.push({ id: link.id, status: result.status });
          await prisma.activityLog.create({
            data: {
              actorEmail: "system@linkscope",
              action: "link.status_changed",
              entityType: "link",
              entityId: link.id,
              meta: { from: previous.status, to: result.status, statusCode: result.statusCode },
            },
          });
        }
      }),
    );
  }

  return ok({ checked: links.length, healthy, broken, changed });
});
