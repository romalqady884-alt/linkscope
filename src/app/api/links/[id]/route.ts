import { prisma } from "@/lib/prisma";
import { handler, ok, fail, requireUser, ApiError } from "@/lib/api";
import { linkUpdateSchema } from "@/lib/validation";
import { linkInclude, refreshLinkMetadata, resolveTagIds, serializeLink } from "@/lib/links";
import { normalizeUrl } from "@/lib/url-safety";
import { isValidSlug } from "@/lib/slug";
import { logActivity } from "@/lib/activity";

type Context = { params: Promise<{ id: string }> };

async function ownedLink(userId: string, id: string) {
  const link = await prisma.link.findFirst({ where: { id, userId }, include: linkInclude });
  if (!link) throw new ApiError("Link not found", 404);
  return link;
}

// GET /api/links/:id
export const GET = handler(async (req: Request, ctx: Context) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;
  const link = await ownedLink(user.id, id);
  return ok({ link: serializeLink(link) });
});

// PATCH /api/links/:id — edit any field.
export const PATCH = handler(async (req: Request, ctx: Context) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;
  await ownedLink(user.id, id);

  const body = linkUpdateSchema.parse(await req.json());
  const data: Record<string, unknown> = {};

  if (body.url !== undefined && body.url !== "") data.url = normalizeUrl(body.url);
  if (body.slug !== undefined && body.slug !== "") {
    if (!isValidSlug(body.slug)) return fail("Invalid slug", 422);
    const clash = await prisma.link.findUnique({ where: { slug: body.slug }, select: { id: true } });
    if (clash && clash.id !== id) return fail("That short code is already taken", 409);
    data.slug = body.slug;
  }
  if (body.title !== undefined) data.title = body.title || null;
  if (body.description !== undefined) data.description = body.description || null;
  if (body.notes !== undefined) data.notes = body.notes || null;
  if (body.isActive !== undefined) data.isActive = body.isActive;

  if (body.collectionId !== undefined) {
    if (!body.collectionId) data.collectionId = null;
    else {
      const collection = await prisma.collection.findFirst({
        where: { id: body.collectionId, userId: user.id },
        select: { id: true },
      });
      data.collectionId = collection?.id ?? null;
    }
  }

  if (body.tags !== undefined) {
    const tagIds = await resolveTagIds(user.id, body.tags ?? []);
    await prisma.linkTag.deleteMany({ where: { linkId: id } });
    if (tagIds.length) {
      await prisma.linkTag.createMany({ data: tagIds.map((tagId) => ({ linkId: id, tagId })) });
    }
  }

  const link = await prisma.link.update({ where: { id }, data, include: linkInclude });

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "link.updated",
    entityType: "link",
    entityId: id,
    meta: { fields: Object.keys(data) },
  });

  // If the destination changed, refresh the preview in the background.
  if (data.url) void refreshLinkMetadata(id, String(data.url));

  return ok({ link: serializeLink(link) });
});

// DELETE /api/links/:id
export const DELETE = handler(async (req: Request, ctx: Context) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;
  const link = await ownedLink(user.id, id);

  await prisma.link.delete({ where: { id } });

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "link.deleted",
    entityType: "link",
    entityId: id,
    meta: { slug: link.slug },
  });

  return ok({ success: true });
});
