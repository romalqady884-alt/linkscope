import { prisma } from "@/lib/prisma";
import { handler, ok, requireAdmin, pagination } from "@/lib/api";
import type { Prisma } from "@prisma/client";

// GET /api/admin/users?q=&page= — every account, newest first.
export const GET = handler(async (req: Request) => {
  await requireAdmin(req);
  const url = new URL(req.url);
  const { page, limit, skip } = pagination(url.searchParams, 20, 100);
  const q = url.searchParams.get("q")?.trim();

  const where: Prisma.UserWhereInput = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { links: true } },
      },
    }),
  ]);

  return ok({
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
      linkCount: u._count.links,
    })),
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});
