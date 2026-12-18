import { prisma } from "@/lib/prisma";
import { handler, ok, requireAdmin, pagination } from "@/lib/api";
import { buildLinkOrderBy, buildLinkWhere, linkInclude, serializeLink } from "@/lib/links";

// GET /api/admin/links?q=&status=&page= — every link on the platform.
export const GET = handler(async (req: Request) => {
  await requireAdmin(req);
  const url = new URL(req.url);
  const { page, limit, skip } = pagination(url.searchParams, 20, 100);

  const where = buildLinkWhere(
    null,
    { q: url.searchParams.get("q"), status: url.searchParams.get("status") },
    true,
  );

  const [total, links] = await Promise.all([
    prisma.link.count({ where }),
    prisma.link.findMany({
      where,
      include: { ...linkInclude, user: { select: { id: true, email: true, name: true } } },
      orderBy: buildLinkOrderBy(url.searchParams.get("sort")),
      skip,
      take: limit,
    }),
  ]);

  return ok({
    links: links.map((link) => ({ ...serializeLink(link), owner: link.user })),
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});
