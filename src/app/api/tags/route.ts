import { prisma } from "@/lib/prisma";
import { handler, ok, requireUser } from "@/lib/api";
import { tagSchema } from "@/lib/validation";

// GET /api/tags — the user's tags with usage counts.
export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  const tags = await prisma.tag.findMany({
    where: { userId: user.id },
    orderBy: { name: "asc" },
    include: { _count: { select: { links: true } } },
  });
  return ok({
    tags: tags.map((t) => ({ id: t.id, name: t.name, color: t.color, linkCount: t._count.links })),
  });
});

// POST /api/tags — create a tag (idempotent: the same name returns the same tag).
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  const body = tagSchema.parse(await req.json());
  const name = body.name.toLowerCase();

  const tag = await prisma.tag.upsert({
    where: { userId_name: { userId: user.id, name } },
    create: { userId: user.id, name, color: body.color || "#8b5cf6" },
    update: {},
  });

  return ok({ tag }, 201);
});
