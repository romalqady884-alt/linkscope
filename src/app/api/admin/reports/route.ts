import { prisma } from "@/lib/prisma";
import { handler, ok, requireAdmin, pagination } from "@/lib/api";

// GET /api/admin/reports?status=OPEN — the moderation queue.
export const GET = handler(async (req: Request) => {
  await requireAdmin(req);
  const url = new URL(req.url);
  const { page, limit, skip } = pagination(url.searchParams, 20, 100);
  const status = url.searchParams.get("status");

  const where = status && ["OPEN", "REVIEWING", "RESOLVED"].includes(status)
    ? { status: status as "OPEN" | "REVIEWING" | "RESOLVED" }
    : {};

  const [total, reports] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        user: { select: { email: true } },
        link: { select: { id: true, slug: true, url: true, title: true, userId: true } },
      },
    }),
  ]);

  return ok({
    reports: reports.map((r) => ({
      id: r.id,
      reason: r.reason,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      reporter: r.user.email,
      link: r.link,
    })),
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});
