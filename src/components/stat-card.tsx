import { Icon } from "./icons";

export function StatCard({
  label,
  value,
  hint,
  icon,
  change,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: string;
  change?: number;
}) {
  const positive = (change ?? 0) >= 0;
  return (
    <div className="card-pad rise">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-muted">{label}</p>
        {icon && (
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-brandsoft text-brand">
            <Icon name={icon} size={15} />
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      <div className="mt-1 flex items-center gap-2 text-xs">
        {change !== undefined && (
          <span className={positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
            {positive ? "▲" : "▼"} {Math.abs(change)}%
          </span>
        )}
        {hint && <span className="text-muted">{hint}</span>}
      </div>
    </div>
  );
}
