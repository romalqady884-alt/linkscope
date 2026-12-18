import { Icon } from "./icons";
import { timeAgo } from "@/lib/format";

const LABELS: Record<string, string> = {
  "link.created": "created a link",
  "link.updated": "updated a link",
  "link.deleted": "deleted a link",
  "link.reported": "reported a link",
  "link.status_changed": "detected a status change",
  "health.checked": "ran a health check",
  "user.registered": "created an account",
  "user.logged_in": "signed in",
  "user.profile_updated": "updated their profile",
  "user.password_changed": "changed their password",
  "user.password_reset": "reset their password",
  "collection.created": "created a collection",
  "collection.updated": "updated a collection",
  "collection.deleted": "deleted a collection",
  "admin.user_updated": "updated a user",
  "admin.report_updated": "updated a report",
};

const TONE: Record<string, string> = {
  "link.deleted": "text-rose-500",
  "link.reported": "text-amber-500",
  "link.status_changed": "text-amber-500",
  "admin.user_updated": "text-brand",
};

export type ActivityRow = {
  id: number;
  actorEmail?: string;
  action: string;
  entityType: string;
  createdAt: string;
};

export function ActivityList({ rows, showActor = false }: { rows: ActivityRow[]; showActor?: boolean }) {
  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-muted">Nothing has happened yet.</p>;
  }

  return (
    <ul className="divide-y">
      {rows.map((row) => (
        <li key={row.id} className="flex items-start gap-3 py-2.5">
          <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-panel2 ${TONE[row.action] ?? "text-muted"}`}>
            <Icon name="sparkles" size={13} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              {showActor && row.actorEmail && <span className="font-medium">{row.actorEmail} </span>}
              {LABELS[row.action] ?? row.action}
              <span className="text-muted"> · {row.entityType}</span>
            </p>
            <p className="text-xs text-muted">{timeAgo(row.createdAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
