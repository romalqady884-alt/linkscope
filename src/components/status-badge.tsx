import { STATUS_CLASS, STATUS_LABEL } from "@/lib/constants";

export function StatusBadge({ status, code }: { status: string; code?: number | null }) {
  return (
    <span className={`badge ${STATUS_CLASS[status] ?? STATUS_CLASS.UNKNOWN}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status] ?? status}
      {code ? <span className="opacity-60">{code}</span> : null}
    </span>
  );
}
