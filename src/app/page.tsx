import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/constants";
import { Icon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";

const FEATURES = [
  {
    icon: "link",
    title: "Short links that stay tidy",
    text: "Readable codes, collections, tags and notes. Edit any field later without breaking links already shared.",
  },
  {
    icon: "sparkles",
    title: "Page previews, automatically",
    text: "LinkScope reads the page you save and keeps its title, description and preview image.",
  },
  {
    icon: "chart",
    title: "Analytics that answer questions",
    text: "Clicks per day, unique visitors, devices, sources and countries, for every link and for the whole account.",
  },
  {
    icon: "alert",
    title: "Broken-link detection",
    text: "A background check hits each destination and flags it the moment it stops answering.",
  },
  {
    icon: "qr",
    title: "QR codes built in",
    text: "Every link gets a downloadable QR code, generated on the server, no third-party service.",
  },
  {
    icon: "shield",
    title: "Safe by default",
    text: "Hashed passwords, httpOnly sessions, validated input, rate limits and protection against SSRF.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white">
            <Icon name="link" size={18} />
          </span>
          {APP_NAME}
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Link href="/dashboard" className="btn-primary">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">
                Sign in
              </Link>
              <Link href="/register" className="btn-primary">
                Get started
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 text-center">
        <span className="badge mx-auto bg-brandsoft text-brand">Full-stack team challenge · 2026</span>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Every link you share, with the numbers behind it.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted">
          {APP_NAME} shortens URLs, extracts page previews, watches for broken destinations and shows exactly who
          clicks what. One dashboard for your links, your collections and your analytics.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href={user ? "/dashboard" : "/register"} className="btn-primary px-5 py-3">
            {user ? "Go to dashboard" : "Create a free account"}
          </Link>
          <Link href="/login" className="btn-ghost px-5 py-3">
            Try the demo account
          </Link>
        </div>
        <p className="mt-3 text-xs text-muted">Demo: demo@linkscope.app · Demo1234</p>

        <div className="card mx-auto mt-12 max-w-4xl overflow-hidden p-2 text-left">
          <div className="rounded-xl bg-[#0b1020] p-6 text-white">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Clicks (30d)", value: "1,284" },
                { label: "Unique visitors", value: "742" },
                { label: "Broken links", value: "1" },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-white/5 p-4">
                  <p className="text-xs text-white/60">{stat.label}</p>
                  <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex h-28 items-end gap-1.5">
              {[18, 30, 24, 42, 36, 55, 48, 62, 51, 70, 64, 82, 74, 90].map((height, index) => (
                <div key={index} className="flex-1 rounded-t bg-gradient-to-t from-indigo-500/40 to-indigo-400" style={{ height: `${height}%` }} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="card-pad">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brandsoft text-brand">
                <Icon name={feature.icon} size={18} />
              </span>
              <h3 className="mt-3 font-semibold">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t px-5 py-8 text-center text-xs text-muted">
        {APP_NAME} · Next.js, PostgreSQL and Prisma · built for the 5-day software team challenge
      </footer>
    </div>
  );
}
