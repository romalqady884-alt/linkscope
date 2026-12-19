import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/constants";
import { Icon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";

// The six things the platform does. The copy is the project's own wording.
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

// Three short steps: what actually happens between pasting a URL and reading
// the numbers.
const STEPS = [
  {
    title: "Paste a link",
    text: "Drop any URL into the dashboard. LinkScope reads the page title, description and preview image for you.",
  },
  {
    title: "Share the short version",
    text: "Every link gets a short code and a downloadable QR code, so it works in chat, on print or in a slide.",
  },
  {
    title: "Watch the numbers",
    text: "Clicks, visitors, devices, sources and countries appear in the analytics view, and dead destinations get flagged.",
  },
];

// The stack, shown as a quiet band under the hero.
const STACK = ["Next.js 16", "React 19", "Tailwind v4", "PostgreSQL", "Prisma", "JWT auth"];

// Decorative bar heights for the sample click trend in the live-feed panel.
const SAMPLE_TREND = [16, 22, 18, 30, 26, 38, 34, 46, 40, 54, 48, 62, 56, 70];

// What the right-hand panel shows before the first link exists.
const LIVE_FEED_STATS = [
  { label: "Links saved", value: "0", caption: "Ready" },
  { label: "Clicks (30d)", value: "0", caption: "Live" },
  { label: "Uptime", value: "—", caption: "SLA" },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  const primaryHref = user ? "/dashboard" : "/register";

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* ---------------------------------------------------------------
          Top bar: round gradient logo mark, wordmark, a small pill label,
          then the theme toggle, a plain sign-in link and the solid button.
          --------------------------------------------------------------- */}
      <header className="border-b border-border/70 bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand to-brand2 text-white">
              <Icon name="link" size={17} />
            </span>
            <span className="whitespace-nowrap text-[17px] font-bold tracking-tight">{APP_NAME}</span>
            <span className="hidden rounded-full border border-border bg-panel px-2.5 py-0.5 text-[11px] font-medium text-muted sm:inline">
              Smart link intelligence
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
            <ThemeToggle />
            {user ? (
              <Link
                href="/dashboard"
                className="btn-primary shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] sm:px-4 sm:text-sm"
              >
                Open dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-2 text-[13px] font-medium text-muted transition hover:text-text sm:px-3 sm:text-sm"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="btn-primary shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] sm:px-4 sm:text-sm"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------------------
          Hero. The headline runs across the full width so its two lines stay
          on two lines, then the pitch and the live-feed preview sit side by
          side. On a phone everything stacks in one column.
          --------------------------------------------------------------- */}
      <section className="relative">
        {/* Soft fuchsia glow sitting behind the headline. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-14 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20">
          {/* Headline block: full width, so the two lines stay on two lines. */}
          <div className="max-w-5xl">
            <span className="badge border border-border bg-panel px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Full-stack team challenge · 2026
            </span>

            <h1 className="mt-5 text-[2.4rem] font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Every link you share,
              <span className="brand-gradient-text mt-1 block">with the numbers behind it.</span>
            </h1>
          </div>

          {/* Second row: the pitch and the capture row on the left, the
              workspace live-feed preview on the right. */}
          <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-start lg:gap-16">
            <div>
              <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                {APP_NAME} shortens URLs, extracts page previews, watches for broken destinations and shows exactly
                who clicks what. One dashboard for your links, your collections and your analytics.
              </p>

              {/* The row behaves like a real form: pressing the button (or Enter)
                opens the sign-up page, or the dashboard when already signed in.
                The input has no name, so nothing is sent in the URL. */}
              <form
                action={primaryHref}
                method="get"
                className="mt-7 flex max-w-xl flex-col gap-2 rounded-2xl border border-border bg-panel p-2 shadow-sm sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  aria-label="Paste a URL"
                  placeholder="Paste a URL to shorten..."
                  className="w-full flex-1 rounded-xl bg-transparent px-3.5 py-2.5 text-sm outline-none placeholder:text-muted/70"
                />
                <button type="submit" className="btn-primary shrink-0 rounded-xl px-5 py-3">
                  {user ? "Open dashboard" : "Start free"}
                  <span aria-hidden="true">→</span>
                </button>
              </form>

              <p className="mt-3 text-xs text-muted">Demo account: demo@linkscope.app · Demo1234</p>
            </div>

            {/* Workspace live-feed panel */}
            <div className="soft-glow rounded-3xl border border-border bg-panel p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                  workspace / live feed
                </p>
                <span className="badge bg-brandsoft text-brand">Auto-check on</span>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {LIVE_FEED_STATS.map((stat) => (
                  <div key={stat.label} className="rounded-2xl bg-panel2 p-3">
                    <p className="text-[11px] font-medium text-muted">{stat.label}</p>
                    <p className="mt-1 text-2xl font-bold leading-none">{stat.value}</p>
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand">
                      {stat.caption}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-border bg-panel2 px-3.5 py-3">
                <span className="text-sm text-muted">No links saved yet</span>
                <span className="badge bg-brandsoft text-brand">Empty</span>
              </div>

              {/* A sample click trend, so the panel looks like the real
                analytics view instead of an empty box. */}
              <div className="mt-2.5 rounded-2xl bg-panel2 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium text-muted">Sample click trend</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">14 days</p>
                </div>
                <div className="mt-2 flex h-12 items-end gap-1">
                  {SAMPLE_TREND.map((height, index) => (
                    <div
                      key={index}
                      className="flex-1 rounded-sm bg-gradient-to-t from-brand/30 to-brand2/70"
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
              </div>

              <p className="mt-3 px-1 text-[11px] leading-relaxed text-muted">
                This panel is what the dashboard shows once your first link is saved.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet band naming the stack the project is built on. */}
      <section className="border-y border-border bg-panel/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-7 gap-y-2 px-5 py-4 sm:px-6 lg:px-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          {STACK.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------
          Features: a left-aligned heading block with a supporting line on
          the right, then six cards.
          --------------------------------------------------------------- */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">What it does</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Six things {APP_NAME} handles for you.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted md:text-right">
            Short links, page previews, analytics, broken-link checks, QR codes and safe defaults, all inside one
            account.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-border bg-panel p-6 transition hover:-translate-y-0.5 hover:border-brand/40"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brandsoft text-brand">
                <Icon name={feature.icon} size={19} />
              </span>
              <h3 className="mt-4 font-semibold">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------
          How it works: heading on the left, numbered steps on the right.
          --------------------------------------------------------------- */}
      <section className="border-y border-border bg-panel/60 py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">How it works</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              From a pasted URL to useful numbers.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Three steps, no setup. Everything runs on our own backend, so the data stays in your account.
            </p>
            <Link href={primaryHref} className="btn-ghost mt-6 rounded-full px-4 py-2">
              {user ? "Open the dashboard" : "Create a free account"}
            </Link>
          </div>

          <ol className="grid gap-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4 rounded-2xl border border-border bg-panel p-5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brandsoft font-mono text-xs font-bold text-brand">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="soft-glow relative overflow-hidden rounded-3xl border border-border bg-panel px-6 py-14 text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[28rem] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl"
          />
          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Start with one link.</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
              Create a free account and the first short link is ready in under a minute. Prefer to look around
              first? The demo account is open.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href={primaryHref} className="btn-primary rounded-full px-5 py-3">
                {user ? "Go to dashboard" : "Get started"}
                <span aria-hidden="true">→</span>
              </Link>
              {!user && (
                <Link href="/login" className="btn-ghost rounded-full px-5 py-3">
                  Try the demo account
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-5 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-xs text-muted sm:flex-row">
          <p>{APP_NAME} · Next.js, PostgreSQL and Prisma · built for the 5-day software team challenge</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="transition hover:text-text">
              Sign in
            </Link>
            <Link href="/register" className="transition hover:text-text">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
