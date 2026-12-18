import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { buildDailySeries, countBy, percentChange, rangeStart, uniqueVisitors } from "@/lib/analytics";
import { displayUrl, formatNumber } from "@/lib/format";
import { StatCard } from "@/components/stat-card";
import { AreaChart, BarList } from "@/components/chart";
import { ActivityList } from "@/components/activity-list";
import { StatusBadge } from "@/components/status-badge";
import { Icon } from "@/components/icons";

export const metadata = { title: "Overview · LinkScope" };
export const dynamic = "force-dynamic"; // always show fresh numbers

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const since = rangeStart(30);
  const previousSince = new Date(since.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [links, clicks, previousClicks, recentActivity] = await Promise.all([
    prisma.link.findMany({
      where: { userId: user.id },
      orderBy: { clickCount: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        url: true,
        clickCount: true,
        status: true,
        lastStatusCode: true,
      },
    }),
    prisma.click.findMany({
      where: { link: { userId: user.id }, clickedAt: { gte: since } },
      select: { clickedAt: true, device: true, referrer: true, ipHash: true, isBot: true },
    }),
    prisma.click.count({ where: { link: { userId: user.id }, clickedAt: { gte: previousSince, lt: since } } }),
    prisma.activityLog.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  const broken = links.filter((l) => l.status === "BROKEN").length;
  const healthy = links.filter((l) => l.status === "HEALTHY").length;
  const daily = buildDailySeries(clicks, 30);
  const devices = countBy(clicks, (c) => c.device);
  const referrers = countBy(clicks, (c) => c.referrer ?? "direct");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Hello, {user.name.split(" ")[0]} 👋</h1>
          <p className="mt-1 text-sm text-muted">Here is what your links did in the last 30 days.</p>
        </div>
        <Link href="/dashboard/links" className="btn-primary">
          <Icon name="plus" />
          New link
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total links" value={formatNumber(links.length)} hint={`${healthy} healthy`} icon="link" />
        <StatCard
          label="Clicks (30d)"
          value={formatNumber(clicks.length)}
          change={percentChange(clicks.length, previousClicks)}
          hint="vs previous 30 days"
          icon="chart"
        />
        <StatCard label="Unique visitors" value={formatNumber(uniqueVisitors(clicks))} hint="deduplicated per day" icon="users" />
        <StatCard label="Broken links" value={formatNumber(broken)} hint={broken ? "needs attention" : "all clear"} icon="alert" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-pad lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Clicks over time</h2>
              <p className="text-xs text-muted">Last 30 days</p>
            </div>
            <Link href="/dashboard/analytics" className="text-xs text-brand hover:underline">
              Full analytics →
            </Link>
          </div>
          <AreaChart data={daily} />
        </div>

        <div className="card-pad">
          <h2 className="mb-4 font-semibold">Devices</h2>
          <BarList items={devices} />
          <h2 className="mb-3 mt-6 font-semibold">Top sources</h2>
          <BarList items={referrers} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-pad">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Top links</h2>
            <Link href="/dashboard/links" className="text-xs text-brand hover:underline">
              View all →
            </Link>
          </div>
          {links.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No links yet. Create your first one.</p>
          ) : (
            <ul className="divide-y">
              {links.slice(0, 5).map((link) => (
                <li key={link.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/dashboard/links/${link.id}`} className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{link.title || link.slug}</p>
                    <p className="truncate text-xs text-muted">{displayUrl(link.url, 40)}</p>
                  </Link>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={link.status} code={link.lastStatusCode} />
                    <span className="w-10 text-right text-sm font-medium">{link.clickCount}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card-pad">
          <h2 className="mb-2 font-semibold">Recent activity</h2>
          <ActivityList
            rows={recentActivity.map((row) => ({
              id: row.id,
              action: row.action,
              entityType: row.entityType,
              createdAt: row.createdAt.toISOString(),
            }))}
          />
        </div>
      </div>
    </div>
  );
}
