"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ADMIN_NAV, APP_NAME, USER_NAV } from "@/lib/constants";
import { Icon } from "./icons";
import { ThemeToggle } from "./theme-toggle";
import { useToast } from "./toast";

type ShellUser = { id: string; name: string; email: string; role: "USER" | "ADMIN" };

export function AppShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isActive = (href: string) =>
    href === "/dashboard" || href === "/admin" ? pathname === href : pathname.startsWith(href);

  async function signOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    toast.push("Signed out", "info");
    router.push("/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
      <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Workspace</p>
      {USER_NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setOpen(false)}
          className={`nav-link ${isActive(item.href) ? "nav-link-active" : ""}`}
        >
          <Icon name={item.icon} />
          {item.label}
        </Link>
      ))}

      {user.role === "ADMIN" && (
        <>
          <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-muted">Administration</p>
          {ADMIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`nav-link ${isActive(item.href) ? "nav-link-active" : ""}`}
            >
              <Icon name={item.icon} />
              {item.label}
            </Link>
          ))}
        </>
      )}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {/* Sidebar — fixed on desktop, slide-over on mobile */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r bg-panel lg:flex">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-5 py-5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white">
            <Icon name="link" size={18} />
          </span>
          <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
        </Link>
        {nav}
        <div className="border-t p-3">
          <div className="mb-2 flex items-center gap-2.5 rounded-xl px-2 py-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brandsoft text-xs font-bold text-brand">
              {user.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </div>
          <button onClick={signOut} disabled={signingOut} className="nav-link w-full text-left">
            <Icon name="logout" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r bg-panel">
            <div className="flex items-center justify-between px-4 py-4">
              <span className="text-lg font-semibold">{APP_NAME}</span>
              <button onClick={() => setOpen(false)} className="btn-ghost btn-sm" aria-label="Close menu">
                <Icon name="x" />
              </button>
            </div>
            {nav}
            <div className="border-t p-3">
              <button onClick={signOut} className="nav-link w-full text-left">
                <Icon name="logout" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b bg-bg/85 px-4 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-2">
            <button onClick={() => setOpen(true)} className="btn-ghost btn-sm lg:hidden" aria-label="Open menu">
              <Icon name="menu" />
            </button>
            <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white">
                <Icon name="link" size={16} />
              </span>
              <span className="font-semibold">{APP_NAME}</span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span className="badge bg-brandsoft text-brand">
              {user.role === "ADMIN" ? "Admin" : "Member"}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8">{children}</main>

        <footer className="border-t px-4 py-4 text-center text-xs text-muted lg:px-8">
          {APP_NAME} · built for the 5-day team challenge
        </footer>
      </div>
    </div>
  );
}
