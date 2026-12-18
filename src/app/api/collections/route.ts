import { prisma } from "@/lib/prisma";
import { handler, ok, requireUser } from "@/lib/api";
import { collectionSchema } from "@/lib/validation";
import { slugify, uniqueSlug } from "@/lib/slug";
import { logActivity } from "@/lib/activity";

// GET /api/collections — the user's collections with link counts.
export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);

  const collections = await prisma.collection.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { links: true } } },
  });

  return ok({
    collections: collections.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      color: c.color,
      linkCount: c._count.links,
      createdAt: c.createdAt.toISOString(),
    })),
  });
});

// POST /api/collections
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  const body = collectionSchema.parse(await req.json());

  const slug = await uniqueSlug(slugify(body.name), async (candidate) => {
    const found = await prisma.collection.findFirst({
      where: { userId: user.id, slug: candidate },
      select: { id: true },
    });
    return Boolean(found);
  });

  const collection = await prisma.collection.create({
    data: {
      userId: user.id,
      name: body.name,
      slug,
      description: body.description || null,
      color: body.color || "#6366f1",
    },
  });

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "collection.created",
    entityType: "collection",
    entityId: collection.id,
    meta: { name: collection.name },
  });

  return ok({ collection }, 201);
});
