"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "./toast";

export function AdminReportActions({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function setStatus(next: string) {
    setBusy(true);
    const response = await fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      toast.push(data.error ?? "Could not update the report", "error");
      return;
    }
    toast.push(`Report marked ${next.toLowerCase()}`, "success");
    router.refresh();
  }

  return (
    <div className="flex justify-end gap-1">
      {status !== "REVIEWING" && (
        <button onClick={() => setStatus("REVIEWING")} disabled={busy} className="btn-ghost btn-sm">
          Review
        </button>
      )}
      {status !== "RESOLVED" && (
        <button onClick={() => setStatus("RESOLVED")} disabled={busy} className="btn-primary btn-sm">
          Resolve
        </button>
      )}
      {status === "RESOLVED" && (
        <button onClick={() => setStatus("OPEN")} disabled={busy} className="btn-ghost btn-sm">
          Reopen
        </button>
      )}
    </div>
  );
}
