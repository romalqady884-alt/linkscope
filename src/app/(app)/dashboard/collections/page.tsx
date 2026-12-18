import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CollectionsView, TagsPanel } from "@/components/collections-view";

export const metadata = { title: "Collections · LinkScope" };
export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [collections, tags] = await Promise.all([
    prisma.collection.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      include: { _count: { select: { links: true } } },
    }),
    prisma.tag.findMany({
      where: { userId: user.id },
      orderBy: { name: "asc" },
      include: { _count: { select: { links: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Collections</h1>
        <p className="mt-1 text-sm text-muted">Group links into folders and tag them across folders.</p>
      </div>

      <CollectionsView
        initial={collections.map((collection) => ({
          id: collection.id,
          name: collection.name,
          description: collection.description,
          color: collection.color,
          linkCount: collection._count.links,
        }))}
      />

      <TagsPanel
        initial={tags.map((tag) => ({ id: tag.id, name: tag.name, color: tag.color, linkCount: tag._count.links }))}
      />
    </div>
  );
}
