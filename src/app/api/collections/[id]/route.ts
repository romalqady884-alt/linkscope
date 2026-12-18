import { prisma } from "@/lib/prisma";
import { handler, ok, requireUser, ApiError } from "@/lib/api";
import { collectionSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

type Context = { params: Promise<{ id: string }> };

// PATCH /api/collections/:id
export const PATCH = handler(async (req: Request, ctx: Context) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;

  const existing = await prisma.collection.findFirst({ where: { id, userId: user.id } });
  if (!existing) throw new ApiError("Collection not found", 404);

  const body = collectionSchema.partial().parse(await req.json());
  const collection = await prisma.collection.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      description: body.description === undefined ? existing.description : body.description || null,
      color: body.color ?? existing.color,
    },
  });

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "collection.updated",
    entityType: "collection",
    entityId: id,
  });

  return ok({ collection });
});

// DELETE /api/collections/:id — links inside are kept, they just lose the folder.
export const DELETE = handler(async (req: Request, ctx: Context) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;

  const existing = await prisma.collection.findFirst({ where: { id, userId: user.id } });
  if (!existing) throw new ApiError("Collection not found", 404);

  await prisma.collection.delete({ where: { id } });

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "collection.deleted",
    entityType: "collection",
    entityId: id,
    meta: { name: existing.name },
  });

  return ok({ success: true });
});
