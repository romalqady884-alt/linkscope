import { prisma } from "@/lib/prisma";
import { handler, ok, requireAdmin, ApiError } from "@/lib/api";
import { reportUpdateSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

type Context = { params: Promise<{ id: string }> };

// PATCH /api/admin/reports/:id — move a report through the queue.
export const PATCH = handler(async (req: Request, ctx: Context) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;

  const reportId = Number(id);
  if (!Number.isInteger(reportId)) throw new ApiError("Report not found", 404);

  const existing = await prisma.report.findUnique({ where: { id: reportId } });
  if (!existing) throw new ApiError("Report not found", 404);

  const body = reportUpdateSchema.parse(await req.json());
  const report = await prisma.report.update({
    where: { id: reportId },
    data: { status: body.status, resolvedAt: body.status === "RESOLVED" ? new Date() : null },
  });

  await logActivity({
    userId: admin.id,
    actorEmail: admin.email,
    action: "admin.report_updated",
    entityType: "report",
    entityId: String(reportId),
    meta: { status: report.status },
  });

  return ok({ report });
});
