export const APP_NAME = "LinkScope";

export const USER_NAV = [
  { href: "/dashboard", label: "Overview", icon: "grid" },
  { href: "/dashboard/links", label: "Links", icon: "link" },
  { href: "/dashboard/collections", label: "Collections", icon: "folder" },
  { href: "/dashboard/analytics", label: "Analytics", icon: "chart" },
  { href: "/dashboard/settings", label: "Settings", icon: "settings" },
] as const;

export const ADMIN_NAV = [
  { href: "/admin", label: "Admin overview", icon: "shield" },
  { href: "/admin/users", label: "Users", icon: "users" },
  { href: "/admin/links", label: "All links", icon: "link" },
  { href: "/admin/reports", label: "Reports", icon: "flag" },
] as const;

export const STATUS_LABEL: Record<string, string> = {
  UNKNOWN: "Not checked",
  HEALTHY: "Healthy",
  REDIRECT: "Redirect",
  BROKEN: "Broken",
};

export const STATUS_CLASS: Record<string, string> = {
  UNKNOWN: "bg-slate-500/10 text-slate-500 dark:text-slate-400",
  HEALTHY: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  REDIRECT: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  BROKEN: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

export const TAG_COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f97316", "#10b981", "#0ea5e9"];
