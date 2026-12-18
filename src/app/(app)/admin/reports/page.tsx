import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/format";
import { requirePageAdmin } from "@/lib/auth";
import { AdminReportActions } from "@/components/admin-report-actions";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Reports · LinkScope admin" };
export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  OPEN: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  REVIEWING: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  RESOLVED: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

export default async function AdminReportsPage() {
  await requirePageAdmin();
  const reports = await prisma.report.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 50,
    include: {
      user: { select: { email: true } },
      link: { select: { slug: true, url: true, title: true, status: true, lastStatusCode: true } },
    },
  });

  const open = reports.filter((r) => r.status === "OPEN").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="mt-1 text-sm text-muted">
          {open} open {open === 1 ? "report" : "reports"} · users flag phishing, spam and dead links here.
        </p>
      </div>

      {reports.length === 0 ? (
        <div className="card px-5 py-14 text-center">
          <h3 className="font-medium">The queue is empty</h3>
          <p className="mt-1 text-sm text-muted">Nothing has been reported yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div key={report.id} className="card-pad">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${STATUS_STYLE[report.status]}`}>{report.status}</span>
                    <span className="text-xs text-muted">{formatDateTime(report.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm">{report.reason}</p>
                  <p className="mt-2 truncate text-xs text-muted">
                    Link: <span className="font-mono text-brand">/s/{report.link.slug}</span> ·{" "}
                    {report.link.url} · reported by {report.user.email}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={report.link.status} code={report.link.lastStatusCode} />
                  <AdminReportActions id={report.id} status={report.status} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
