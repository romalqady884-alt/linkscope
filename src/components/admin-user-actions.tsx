"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "./toast";

export function AdminUserActions({
  user,
  isSelf,
}: {
  user: { id: string; role: string; isActive: boolean };
  isSelf: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function update(payload: { role?: string; isActive?: boolean }) {
    setBusy(true);
    const response = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      toast.push(data.error ?? "Could not update the user", "error");
      return;
    }
    toast.push("User updated", "success");
    router.refresh();
  }

  if (isSelf) return <span className="text-xs text-muted">You</span>;

  return (
    <div className="flex justify-end gap-1">
      <button
        onClick={() => update({ role: user.role === "ADMIN" ? "USER" : "ADMIN" })}
        disabled={busy}
        className="btn-ghost btn-sm"
      >
        {user.role === "ADMIN" ? "Make member" : "Make admin"}
      </button>
      <button
        onClick={() => update({ isActive: !user.isActive })}
        disabled={busy}
        className={user.isActive ? "btn-danger btn-sm" : "btn-ghost btn-sm"}
      >
        {user.isActive ? "Deactivate" : "Activate"}
      </button>
    </div>
  );
}
