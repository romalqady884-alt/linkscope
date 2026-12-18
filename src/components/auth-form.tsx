"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "./toast";

type Mode = "login" | "register" | "forgot" | "reset";

const COPY: Record<Mode, { title: string; subtitle: string; cta: string }> = {
  login: { title: "Welcome back", subtitle: "Sign in to your LinkScope workspace.", cta: "Sign in" },
  register: { title: "Create your account", subtitle: "Start shortening links in under a minute.", cta: "Create account" },
  forgot: { title: "Forgot your password?", subtitle: "Enter your email and we will create a reset link.", cta: "Send reset link" },
  reset: { title: "Choose a new password", subtitle: "Pick something you have not used before.", cta: "Update password" },
};

export function AuthForm({ mode, token = "" }: { mode: Mode; token?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetUrl, setResetUrl] = useState<string | null>(null);
  const copy = COPY[mode];

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResetUrl(null);

    const form = new FormData(event.currentTarget);
    const payload: Record<string, string> = {};
    form.forEach((value, key) => {
      payload[key] = String(value);
    });

    const endpoint =
      mode === "login"
        ? "/api/auth/login"
        : mode === "register"
          ? "/api/auth/register"
          : mode === "forgot"
            ? "/api/auth/forgot-password"
            : "/api/auth/reset-password";

    if (mode === "reset") payload.token = token;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      if (mode === "login" || mode === "register") {
        toast.push(mode === "login" ? "Welcome back!" : "Account created. Welcome!", "success");
        router.push("/dashboard");
        router.refresh();
        return;
      }

      if (mode === "forgot") {
        toast.push(data.message ?? "Reset link created", "success");
        if (data.resetUrl) setResetUrl(data.resetUrl);
      }

      if (mode === "reset") {
        toast.push("Password updated. You can sign in now.", "success");
        router.push("/login");
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{copy.title}</h1>
      <p className="mt-1.5 text-sm text-muted">{copy.subtitle}</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {mode === "register" && (
          <div>
            <label className="label" htmlFor="name">
              Name
            </label>
            <input id="name" name="name" className="input" placeholder="Your name" required minLength={2} autoComplete="name" />
          </div>
        )}

        {mode !== "reset" && (
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>
        )}

        {mode !== "forgot" && (
          <div>
            <div className="flex items-center justify-between">
              <label className="label" htmlFor="password">
                {mode === "reset" ? "New password" : "Password"}
              </label>
              {mode === "login" && (
                <Link href="/forgot-password" className="mb-1.5 text-xs text-brand hover:underline">
                  Forgot?
                </Link>
              )}
            </div>
            <input
              id="password"
              name="password"
              type="password"
              className="input"
              placeholder={mode === "login" ? "Your password" : "At least 8 characters, 1 number"}
              required
              minLength={8}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? "Please wait…" : copy.cta}
        </button>
      </form>

      {resetUrl && (
        <div className="mt-4 rounded-xl border bg-panel2 p-3 text-sm">
          <p className="text-muted">No email provider is connected yet, so use this link directly:</p>
          <Link href={resetUrl} className="mt-1 block break-all text-brand hover:underline">
            {resetUrl}
          </Link>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        {mode === "login" && (
          <>
            New here?{" "}
            <Link href="/register" className="font-medium text-brand hover:underline">
              Create an account
            </Link>
          </>
        )}
        {mode === "register" && (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-brand hover:underline">
              Sign in
            </Link>
          </>
        )}
        {(mode === "forgot" || mode === "reset") && (
          <Link href="/login" className="font-medium text-brand hover:underline">
            Back to sign in
          </Link>
        )}
      </p>

      {mode === "login" && (
        <div className="mt-6 rounded-xl border bg-panel2 p-3 text-xs text-muted">
          <p className="font-medium text-text">Demo accounts (after seeding)</p>
          <p className="mt-1">admin@linkscope.app · Admin1234</p>
          <p>demo@linkscope.app · Demo1234</p>
        </div>
      )}
    </div>
  );
}
