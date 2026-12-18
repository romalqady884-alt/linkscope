import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { shortUrl } from "./format";
import { extractMetadata } from "./metadata";
import { normalizeUrl } from "./url-safety";

// Everything the UI needs about a link, in one place, so API responses and
// server-rendered pages look exactly the same.
export const linkInclude = {
  collection: { select: { id: true, name: true, color: true, slug: true } },
  tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
} satisfies Prisma.LinkInclude;

export type LinkWithRelations = Prisma.LinkGetPayload<{ include: typeof linkInclude }>;

export type SerializedLink = {
  id: string;
  slug: string;
  url: string;
  shortUrl: string;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  faviconUrl: string | null;
  notes: string | null;
  isActive: boolean;
  clickCount: number;
  status: string;
  lastStatusCode: number | null;
  lastCheckedAt: string | null;
  lastCheckError: string | null;
  createdAt: string;
  updatedAt: string;
  collection: { id: string; name: string; color: string; slug: string } | null;
  tags: { id: string; name: string; color: string }[];
};

export function serializeLink(link: LinkWithRelations): SerializedLink {
  return {
    id: link.id,
    slug: link.slug,
    url: link.url,
    shortUrl: shortUrl(link.slug),
    title: link.title,
    description: link.description,
    imageUrl: link.imageUrl,
    faviconUrl: link.faviconUrl,
    notes: link.notes,
    isActive: link.isActive,
    clickCount: link.clickCount,
    status: link.status,
    lastStatusCode: link.lastStatusCode,
    lastCheckedAt: link.lastCheckedAt?.toISOString() ?? null,
    lastCheckError: link.lastCheckError,
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
    collection: link.collection,
    tags: link.tags.map((entry) => entry.tag),
  };
}

export type LinkFilters = {
  q?: string | null;
  status?: string | null;
  collectionId?: string | null;
  tag?: string | null;
  sort?: string | null;
};

/** Build the Prisma "where" clause for the links list (always scoped to one user
 *  unless `allUsers` is true, which only admin routes use). */
export function buildLinkWhere(
  userId: string | null,
  filters: LinkFilters,
  allUsers = false,
): Prisma.LinkWhereInput {
  const where: Prisma.LinkWhereInput = {};
  if (!allUsers && userId) where.userId = userId;

  if (filters.q) {
    const q = filters.q.trim();
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { url: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }
  if (filters.status && ["HEALTHY", "BROKEN", "REDIRECT", "UNKNOWN"].includes(filters.status)) {
    where.status = filters.status as "HEALTHY" | "BROKEN" | "REDIRECT" | "UNKNOWN";
  }
  if (filters.collectionId === "none") where.collectionId = null;
  else if (filters.collectionId) where.collectionId = filters.collectionId;
  if (filters.tag) where.tags = { some: { tag: { name: filters.tag } } };

  return where;
}

export function buildLinkOrderBy(sort?: string | null): Prisma.LinkOrderByWithRelationInput {
  switch (sort) {
    case "oldest":
      return { createdAt: "asc" };
    case "clicks":
      return { clickCount: "desc" };
    case "title":
      return { title: "asc" };
    case "checked":
      return { lastCheckedAt: "desc" };
    default:
      return { createdAt: "desc" };
  }
}

/** Find or create tags by name and return their ids. */
export async function resolveTagIds(userId: string, names: string[]): Promise<string[]> {
  const cleaned = [...new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean))].slice(0, 10);
  const ids: string[] = [];
  for (const name of cleaned) {
    const tag = await prisma.tag.upsert({
      where: { userId_name: { userId, name } },
      create: { userId, name },
      update: {},
      select: { id: true },
    });
    ids.push(tag.id);
  }
  return ids;
}

/** Fetch the page at link.url and store title / description / image / favicon.
 *  Failures are swallowed: a bad page should not stop the user from saving a link. */
export async function refreshLinkMetadata(linkId: string, url: string): Promise<boolean> {
  try {
    const meta = await extractMetadata(url);
    await prisma.link.update({
      where: { id: linkId },
      data: {
        title: meta.title,
        description: meta.description,
        imageUrl: meta.imageUrl,
        faviconUrl: meta.faviconUrl,
      },
    });
    return true;
  } catch (error) {
    console.error("[metadata] could not read page:", error instanceof Error ? error.message : error);
    return false;
  }
}

export function normalizedUrlOrThrow(input: string): string {
  return normalizeUrl(input);
}
