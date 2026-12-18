import { prisma } from "@/lib/prisma";
import { handler, ok, fail, requireUser, pagination, enforceRateLimit } from "@/lib/api";
import { linkCreateSchema } from "@/lib/validation";
import {
  buildLinkOrderBy,
  buildLinkWhere,
  linkInclude,
  refreshLinkMetadata,
  resolveTagIds,
  serializeLink,
} from "@/lib/links";
import { normalizeUrl } from "@/lib/url-safety";
import { uniqueSlug, isValidSlug } from "@/lib/slug";
import { logActivity } from "@/lib/activity";
import { checkLinkHealth } from "@/lib/health";

// GET /api/links — the signed-in user's links, with search, filters and paging.
export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  const url = new URL(req.url);
  const { page, limit, skip } = pagination(url.searchParams, 10, 50);

  const where = buildLinkWhere(user.id, {
    q: url.searchParams.get("q"),
    status: url.searchParams.get("status"),
    collectionId: url.searchParams.get("collectionId"),
    tag: url.searchParams.get("tag"),
  });

  const [total, links] = await Promise.all([
    prisma.link.count({ where }),
    prisma.link.findMany({
      where,
      include: linkInclude,
      orderBy: buildLinkOrderBy(url.searchParams.get("sort")),
      skip,
      take: limit,
    }),
  ]);

  return ok({
    links: links.map(serializeLink),
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});

// POST /api/links — create a short link. Metadata and the first health check run
// in the background so the response is fast.
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  enforceRateLimit(req, "link-create", 30, 60 * 1000); // 30 links per minute

  const body = linkCreateSchema.parse(await req.json());

  const destination = normalizeUrl(body.url);

  if (body.slug && !isValidSlug(body.slug)) {
    return fail("Invalid slug", 422);
  }

  const slug = await uniqueSlug(body.slug || body.title || undefined, async (candidate) => {
    const found = await prisma.link.findUnique({ where: { slug: candidate }, select: { id: true } });
    return Boolean(found);
  });

  // A collection can only be used by its owner.
  let collectionId: string | null = null;
  if (body.collectionId) {
    const collection = await prisma.collection.findFirst({
      where: { id: body.collectionId, userId: user.id },
      select: { id: true },
    });
    collectionId = collection?.id ?? null;
  }

  const tagIds = body.tags?.length ? await resolveTagIds(user.id, body.tags) : [];

  const link = await prisma.link.create({
    data: {
      userId: user.id,
      collectionId,
      slug,
      url: destination,
      title: body.title || null,
      description: body.description || null,
      notes: body.notes || null,
      tags: { create: tagIds.map((tagId) => ({ tagId })) },
    },
    include: linkInclude,
  });

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "link.created",
    entityType: "link",
    entityId: link.id,
    meta: { slug: link.slug, url: link.url },
  });

  // Background work: metadata extraction then the first health check.
  void (async () => {
    if (!body.title) await refreshLinkMetadata(link.id, link.url);
    const health = await checkLinkHealth(link.url);
    await prisma.link.update({
      where: { id: link.id },
      data: {
        status: health.status,
        lastStatusCode: health.statusCode,
        lastCheckedAt: new Date(),
        lastCheckError: health.error,
      },
    });
  })();

  return ok({ link: serializeLink(link) }, 201);
});
