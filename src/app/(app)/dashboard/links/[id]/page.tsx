import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { linkInclude, serializeLink } from "@/lib/links";
import { displayUrl, formatDate, formatDateTime, timeAgo } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { LinkDetailActions } from "@/components/link-detail-actions";
import { LinkAnalytics } from "@/components/link-analytics";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function LinkDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const link = await prisma.link.findFirst({ where: { id, userId: user.id }, include: linkInclude });
  if (!link) notFound();

  const [collections, health] = await Promise.all([
    prisma.collection.findMany({ where: { userId: user.id }, select: { id: true, name: true, color: true } }),
    prisma.healthCheck.findMany({ where: { linkId: id }, orderBy: { checkedAt: "desc" }, take: 8 }),
  ]);

  const serialized = serializeLink(link);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/dashboard/links" className="text-sm text-muted hover:text-text">
          ← Back to links
        </Link>
      </div>

      <div className="card-pad">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border bg-panel2">
              {link.faviconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={link.faviconUrl} alt="" className="h-6 w-6" />
              ) : (
                <Icon name="link" size={20} />
              )}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight">{link.title || link.slug}</h1>
              <p className="truncate text-sm text-muted">{displayUrl(link.url, 70)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge status={link.status} code={link.lastStatusCode} />
                <span className="badge bg-panel2 text-muted">
                  <Icon name="link" size={11} /> /s/{link.slug}
                </span>
                {link.collection && (
                  <span className="badge bg-panel2 text-muted">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: link.collection.color }} />
                    {link.collection.name}
                  </span>
                )}
                {!link.isActive && <span className="badge bg-rose-500/10 text-rose-600">disabled</span>}
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-semibold">{link.clickCount}</p>
            <p className="text-xs text-muted">total clicks</p>
          </div>
        </div>

        <div className="mt-5">
          <LinkDetailActions link={serialized} collections={collections} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-pad lg:col-span-2">
          <h2 className="mb-3 font-semibold">Preview</h2>
          {link.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={link.imageUrl} alt="" className="mb-3 max-h-64 w-full rounded-xl border object-cover" />
          ) : (
            <div className="mb-3 grid h-32 place-items-center rounded-xl border bg-panel2 text-xs text-muted">
              No preview image found on the page
            </div>
          )}
          <p className="text-sm text-muted">{link.description || "No description was found on the page."}</p>
          {link.notes && (
            <div className="mt-4 rounded-xl border bg-panel2 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Private notes</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{link.notes}</p>
            </div>
          )}
          {link.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {link.tags.map(({ tag }) => (
                <span key={tag.id} className="badge" style={{ background: `${tag.color}1a`, color: tag.color }}>
                  #{tag.name}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card-pad">
            <h2 className="mb-3 font-semibold">Health</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Last check</dt>
                <dd>{timeAgo(link.lastCheckedAt)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Status code</dt>
                <dd className="font-mono">{link.lastStatusCode ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Created</dt>
                <dd>{formatDate(link.createdAt)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Updated</dt>
                <dd>{formatDate(link.updatedAt)}</dd>
              </div>
            </dl>
            {link.lastCheckError && (
              <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
                {link.lastCheckError}
              </p>
            )}
          </div>

          <div className="card overflow-hidden">
            <h2 className="border-b px-4 py-3 font-semibold">Check history</h2>
            {health.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">No checks yet.</p>
            ) : (
              <ul className="divide-y text-sm">
                {health.map((check) => (
                  <li key={check.id} className="flex items-center justify-between px-4 py-2">
                    <span className="text-muted">{formatDateTime(check.checkedAt)}</span>
                    <span className={check.ok ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                      {check.statusCode ?? "ERR"} · {check.responseTimeMs ?? 0}ms
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <LinkAnalytics linkId={link.id} />
    </div>
  );
}
