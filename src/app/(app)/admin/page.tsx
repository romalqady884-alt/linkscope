import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buildDailySeries, rangeStart } from "@/lib/analytics";
import { requirePageAdmin } from "@/lib/auth";
import { formatNumber } from "@/lib/format";
import { StatCard } from "@/components/stat-card";
import { AreaChart } from "@/components/chart";
import { ActivityList } from "@/components/activity-list";

export const metadata = { title: "Admin · LinkScope" };
export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requirePageAdmin();
  const since = rangeStart(14);

  const [users, links, clicks, openReports, newUsers, recentClicks, topLinks, activity, broken] = await Promise.all([
    prisma.user.count(),
    prisma.link.count(),
    prisma.click.count(),
    prisma.report.count({ where: { status: "OPEN" } }),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.click.findMany({ where: { clickedAt: { gte: since } }, select: { clickedAt: true } }),
    prisma.link.findMany({
      orderBy: { clickCount: "desc" },
      take: 5,
      select: { id: true, slug: true, title: true, clickCount: true, user: { select: { email: true } } },
    }),
    prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.link.count({ where: { status: "BROKEN" } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Admin overview</h1>
          <p className="mt-1 text-sm text-muted">Platform health, growth and the moderation queue.</p>
        </div>
        <Link href="/admin/reports" className="btn-ghost">
          {openReports} open reports
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Users" value={formatNumber(users)} hint={`${newUsers} new in 14 days`} icon="users" />
        <StatCard label="Links" value={formatNumber(links)} hint={`${broken} broken`} icon="link" />
        <StatCard label="Clicks (all time)" value={formatNumber(clicks)} hint={`${recentClicks.length} in 14 days`} icon="chart" />
        <StatCard label="Open reports" value={formatNumber(openReports)} hint="needs review" icon="flag" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-pad lg:col-span-2">
          <h2 className="mb-4 font-semibold">Platform clicks · last 14 days</h2>
          <AreaChart data={buildDailySeries(recentClicks, 14)} height={200} />
        </div>
        <div className="card-pad">
          <h2 className="mb-3 font-semibold">Top links</h2>
          <ul className="divide-y">
            {topLinks.map((link) => (
              <li key={link.id} className="py-2.5">
                <p className="truncate text-sm font-medium">{link.title || link.slug}</p>
                <p className="truncate text-xs text-muted">
                  {link.user.email} · {link.clickCount} clicks
                </p>
              </li>
            ))}
            {topLinks.length === 0 && <li className="py-6 text-center text-sm text-muted">No links yet.</li>}
          </ul>
        </div>
      </div>

      <div className="card-pad">
        <h2 className="mb-2 font-semibold">Recent platform activity</h2>
        <ActivityList
          showActor
          rows={activity.map((row) => ({
            id: row.id,
            actorEmail: row.actorEmail,
            action: row.action,
            entityType: row.entityType,
            createdAt: row.createdAt.toISOString(),
          }))}
        />
      </div>
    </div>
  );
}
