import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buildLinkOrderBy, buildLinkWhere } from "@/lib/links";
import { requirePageAdmin } from "@/lib/auth";
import { displayUrl, formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "All links · LinkScope admin" };
export const dynamic = "force-dynamic";

export default async function AdminLinksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requirePageAdmin();
  const { q, status } = await searchParams;

  const where = buildLinkWhere(null, { q, status }, true);
  const links = await prisma.link.findMany({
    where,
    include: { user: { select: { email: true } }, collection: { select: { name: true, color: true } } },
    orderBy: buildLinkOrderBy("newest"),
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">All links</h1>
          <p className="mt-1 text-sm text-muted">{links.length} links on the platform.</p>
        </div>
        <form className="flex flex-wrap gap-2">
          <input name="q" defaultValue={q ?? ""} placeholder="Search title, URL or code" className="input w-56 py-2 text-xs" />
          <select name="status" defaultValue={status ?? ""} className="input w-auto py-2 text-xs">
            <option value="">Any status</option>
            <option value="HEALTHY">Healthy</option>
            <option value="REDIRECT">Redirect</option>
            <option value="BROKEN">Broken</option>
            <option value="UNKNOWN">Not checked</option>
          </select>
          <button type="submit" className="btn-ghost btn-sm">
            Filter
          </button>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b bg-panel2">
              <tr>
                <th className="th">Link</th>
                <th className="th">Owner</th>
                <th className="th">Status</th>
                <th className="th">Clicks</th>
                <th className="th">Created</th>
              </tr>
            </thead>
            <tbody>
              {links.map((link) => (
                <tr key={link.id} className="border-b last:border-0">
                  <td className="td max-w-[320px]">
                    <p className="truncate font-medium">{link.title || link.slug}</p>
                    <p className="truncate text-xs text-muted">{displayUrl(link.url, 50)}</p>
                    <p className="font-mono text-[11px] text-brand">/s/{link.slug}</p>
                  </td>
                  <td className="td text-xs">{link.user.email}</td>
                  <td className="td">
                    <StatusBadge status={link.status} code={link.lastStatusCode} />
                  </td>
                  <td className="td">{link.clickCount}</td>
                  <td className="td text-xs text-muted">{formatDate(link.createdAt)}</td>
                </tr>
              ))}
              {links.length === 0 && (
                <tr>
                  <td colSpan={5} className="td py-10 text-center text-muted">
                    No links match this search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted">
        Need the user list? <Link href="/admin/users" className="text-brand hover:underline">Manage users</Link>
      </p>
    </div>
  );
}
