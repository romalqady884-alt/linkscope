import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { buildLinkOrderBy, buildLinkWhere, linkInclude, serializeLink } from "@/lib/links";
import { LinksView } from "@/components/links-view";

export const metadata = { title: "Links · LinkScope" };
export const dynamic = "force-dynamic";

export default async function LinksPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [links, total, collections, tags] = await Promise.all([
    prisma.link.findMany({
      where: buildLinkWhere(user.id, {}),
      include: linkInclude,
      orderBy: buildLinkOrderBy("newest"),
      take: 10,
    }),
    prisma.link.count({ where: { userId: user.id } }),
    prisma.collection.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true, color: true } }),
    prisma.tag.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true, color: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Links</h1>
        <p className="mt-1 text-sm text-muted">
          Shorten, organise and monitor every link you own. {total} in total.
        </p>
      </div>

      <LinksView
        initialLinks={links.map(serializeLink)}
        initialPagination={{ page: 1, limit: 10, total, pages: Math.max(1, Math.ceil(total / 10)) }}
        collections={collections}
        tags={tags}
      />
    </div>
  );
}
