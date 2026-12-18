import { prisma } from "@/lib/prisma";
import { handler, ok, fail, requireUser, enforceRateLimit } from "@/lib/api";
import { reportSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

// POST /api/reports — a signed-in user flags a link (phishing, spam, dead).
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  enforceRateLimit(req, "report", 5, 60 * 60 * 1000); // 5 reports per hour

  const body = reportSchema.parse(await req.json());
  const link = await prisma.link.findUnique({ where: { id: body.linkId }, select: { id: true, slug: true } });
  if (!link) return fail("Link not found", 404);

  // One report per link: reporting twice just updates the reason.
  const report = await prisma.report.upsert({
    where: { linkId: link.id },
    create: { linkId: link.id, userId: user.id, reason: body.reason },
    update: { reason: body.reason, status: "OPEN", resolvedAt: null },
  });

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "link.reported",
    entityType: "link",
    entityId: link.id,
    meta: { reportId: report.id },
  });

  return ok({ report }, 201);
});
