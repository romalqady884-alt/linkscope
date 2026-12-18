"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "./toast";

export function SettingsForm({ user }: { user: { name: string; email: string; role: string; createdAt: string } }) {
  const router = useRouter();
  const toast = useToast();
  const [savingName, setSavingName] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingName(true);
    setError(null);
    const name = String(new FormData(event.currentTarget).get("name") ?? "");
    const response = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await response.json();
    setSavingName(false);
    if (!response.ok) {
      setError(data.error ?? "Could not update your profile");
      return;
    }
    toast.push("Profile updated", "success");
    router.refresh();
  }

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingPassword(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        currentPassword: String(form.get("currentPassword") ?? ""),
        newPassword: String(form.get("newPassword") ?? ""),
      }),
    });
    const data = await response.json();
    setSavingPassword(false);
    if (!response.ok) {
      setError(data.error ?? "Could not change your password");
      return;
    }
    toast.push("Password changed", "success");
    (event.target as HTMLFormElement).reset();
  }

  return (
    <div className="space-y-4">
      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <div className="card-pad">
        <h2 className="font-semibold">Profile</h2>
        <p className="mt-1 text-sm text-muted">This is the name shown in the dashboard.</p>
        <form onSubmit={saveName} className="mt-4 space-y-4">
          <div>
            <label className="label" htmlFor="name">
              Display name
            </label>
            <input id="name" name="name" className="input" defaultValue={user.name} required minLength={2} />
          </div>
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input id="email" className="input" defaultValue={user.email} disabled />
            <p className="mt-1 text-xs text-muted">Email changes are not part of this MVP.</p>
          </div>
          <button type="submit" className="btn-primary" disabled={savingName}>
            {savingName ? "Saving…" : "Save profile"}
          </button>
        </form>
      </div>

      <div className="card-pad">
        <h2 className="font-semibold">Password</h2>
        <p className="mt-1 text-sm text-muted">Use at least 8 characters with one number.</p>
        <form onSubmit={savePassword} className="mt-4 space-y-4">
          <div>
            <label className="label" htmlFor="currentPassword">
              Current password
            </label>
            <input id="currentPassword" name="currentPassword" type="password" className="input" required autoComplete="current-password" />
          </div>
          <div>
            <label className="label" htmlFor="newPassword">
              New password
            </label>
            <input id="newPassword" name="newPassword" type="password" className="input" required minLength={8} autoComplete="new-password" />
          </div>
          <button type="submit" className="btn-primary" disabled={savingPassword}>
            {savingPassword ? "Saving…" : "Change password"}
          </button>
        </form>
      </div>

      <div className="card-pad">
        <h2 className="font-semibold">Account</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Role</dt>
            <dd>{user.role}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Member since</dt>
            <dd>{new Date(user.createdAt).toLocaleDateString()}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
