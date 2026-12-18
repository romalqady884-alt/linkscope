import { prisma } from "@/lib/prisma";
import { handler, ok, requireUser, ApiError, enforceRateLimit } from "@/lib/api";
import { checkLinkHealth } from "@/lib/health";
import { logActivity } from "@/lib/activity";

type Context = { params: Promise<{ id: string }> };

// POST /api/links/:id/check — run a health check right now.
export const POST = handler(async (req: Request, ctx: Context) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;
  enforceRateLimit(req, "link-check", 20, 60 * 1000);

  const link = await prisma.link.findFirst({ where: { id, userId: user.id } });
  if (!link) throw new ApiError("Link not found", 404);

  const health = await checkLinkHealth(link.url);

  await prisma.$transaction([
    prisma.link.update({
      where: { id },
      data: {
        status: health.status,
        lastStatusCode: health.statusCode,
        lastCheckedAt: new Date(),
        lastCheckError: health.error,
      },
    }),
    prisma.healthCheck.create({
      data: {
        linkId: id,
        ok: health.ok,
        statusCode: health.statusCode,
        responseTimeMs: health.responseTimeMs,
        error: health.error,
      },
    }),
  ]);

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "health.checked",
    entityType: "link",
    entityId: id,
    meta: { status: health.status, statusCode: health.statusCode },
  });

  return ok({ result: health });
});
