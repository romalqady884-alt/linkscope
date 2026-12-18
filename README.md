# LinkScope — smart link management & link intelligence

LinkScope turns long URLs into short links, pulls a preview from the destination page, watches
every link for breakage, and shows you who clicks what.

Built for the **5-day software team challenge**: a real Next.js app with a real PostgreSQL
database, a REST API, authentication with roles, an analytics dashboard and an admin panel.

---

## 1. What is inside

| Area | What it does |
| --- | --- |
| **Auth** | Register, login, logout, forgot password (single-use token, 30 min), profile + password change, httpOnly JWT cookie, `USER` / `ADMIN` roles, protected pages and API routes |
| **Links** | Create / edit / delete, custom or generated short code, enable/disable, private notes, collections, tags, search + filter + sort + pagination |
| **Short links** | `GET /s/:slug` records the click then redirects (307). Bots are recorded but excluded from the counter |
| **Link intelligence** | Title, description, preview image and favicon extracted from Open Graph / Twitter / plain HTML tags; HTTP health check (HEAD then GET) with status classification, response time and error message |
| **Broken-link detection** | Manual "Check now" per link, plus a background job (`/api/cron/health`) that re-checks stale links and logs a status change |
| **Analytics** | Totals, clicks per day, unique visitors (hashed IP), devices, referrers, countries, top links, per-link detail with 7 / 30 / 90 day ranges |
| **Admin** | Platform stats, user list with role + activation controls, all links, moderation queue for user reports, activity log |
| **UI/UX** | Responsive SaaS layout, dark / light mode, toasts, loading skeletons, empty states, error boundaries |

## 2. Stack (and why)

| Layer | Choice | Why this one |
| --- | --- | --- |
| Framework | **Next.js 16 (App Router) + React 19 + TypeScript** | Frontend and backend in one project, one deploy, typed end to end. Server Components read the database directly, so pages are fast without an extra API call |
| Styling | **Tailwind CSS 4** | Design system in the markup, no CSS files to keep in sync. Theme colours live in one place (`globals.css`) |
| Database | **PostgreSQL** | Relational data with real foreign keys (users → links → clicks), strong indexing, free hosted tiers |
| ORM | **Prisma 6** | One schema file that generates the client, the types and the SQL. Migrations are one command |
| Auth | **JWT in an httpOnly cookie (`jose`) + bcrypt (`bcryptjs`)** | Small, explicit and easy to explain: no hidden session table, no third-party service |
| Validation | **Zod 4** | One schema per endpoint, shared error messages |
| QR codes | **`qrcode`** | Generated on the server as a PNG data URL — no external image service |
| Charts | **Hand-written SVG** | No chart library in the bundle; every coordinate is readable in `chart.tsx` |
| Tests | **Vitest** | Fast unit tests of the pure logic (slug, SSRF guard, analytics, health mapping) |
| Deploy | **Vercel + Neon** | Free tiers, no server to manage, both work from a browser |

## 3. Run it locally (step by step)

You need **Node.js 20 or newer** (`node -v`). Get it from <https://nodejs.org> if you do not have it.

### Step 1 — create a free PostgreSQL database (Neon)

1. Go to <https://neon.com>, sign up and create a project (any region close to you).
2. Open **Connection string** and copy the URL. It looks like
   `postgresql://user:password@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`.
3. Keep it — this is your `DATABASE_URL`.

> Any PostgreSQL works (local install, Supabase, Railway). Neon is the shortest path because it
> needs no installation.

### Step 2 — install the project

```bash
cd linkscope
npm install
```

### Step 3 — create the `.env` file

Copy `.env.example` to `.env` and fill in the four values:

```bash
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

```env
DATABASE_URL="postgresql://...your Neon URL..."
AUTH_SECRET="a long random string, at least 32 characters"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
CRON_SECRET="any random string"
```

Generate `AUTH_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Step 4 — create the tables and the demo data

```bash
npx prisma db push     # creates every table in the database
npm run db:seed        # 3 users, 9 links, ~530 clicks, one report
```

### Step 5 — start it

```bash
npm run dev
```

Open <http://localhost:3000>.

**Demo accounts created by the seed**

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@linkscope.app` | `Admin1234` |
| User | `demo@linkscope.app` | `Demo1234` |

## 4. Deploy to Vercel (10 minutes)

1. **Push the code to GitHub.** Create an empty repository, then:
   ```bash
   git init
   git add .
   git commit -m "LinkScope: full-stack link platform"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/linkscope.git
   git push -u origin main
   ```
2. **Import it on Vercel**: <https://vercel.com/new> → *Import Git Repository* → pick `linkscope`.
   Framework is detected as Next.js; do not change the build settings.
3. **Add the environment variables** (Project → Settings → Environment Variables), same four names
   as in `.env`:
   - `DATABASE_URL` — the Neon URL
   - `AUTH_SECRET` — the long random string
   - `NEXT_PUBLIC_APP_URL` — `https://your-project.vercel.app`
   - `CRON_SECRET` — any random string
4. **Deploy**, then open the URL. The tables already exist because you ran `db push` against the
   same Neon database.
5. **Redeploy once** after setting `NEXT_PUBLIC_APP_URL` to the real Vercel URL so short links show
   the correct domain (this variable is baked in at build time).
6. **Daily health checks**: `vercel.json` registers a cron that calls `/api/cron/health` every day
   at 03:00 UTC. Vercel sends `Authorization: Bearer $CRON_SECRET` automatically. To run it by hand:
   ```bash
   curl -H "x-cron-secret: YOUR_CRON_SECRET" https://your-project.vercel.app/api/cron/health
   ```

## 5. Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build (this is what Vercel runs) |
| `npm start` | Serve the production build locally |
| `npm run lint` | ESLint |
| `npm test` | Run the Vitest unit tests |
| `npx prisma db push` | Sync the schema to the database |
| `npm run db:seed` | Reset and fill the database with demo data |
| `npm run db:studio` | Prisma Studio, a GUI to browse the tables |

## 6. Folder structure

```
prisma/
  schema.prisma          # 10 tables, enums, relations, indexes
  seed.mjs               # demo users, links, clicks, health checks, report
src/
  app/
    page.tsx             # landing page
    (auth)/              # login, register, forgot-password, reset-password
    (app)/               # signed-in area (sidebar layout)
      dashboard/         # overview, links, link detail, collections, analytics, settings
      admin/             # overview, users, all links, reports
    api/                 # REST API (auth, links, collections, tags, analytics, admin, cron)
    s/[slug]/route.ts    # the public short link: record click, then redirect
  components/            # UI: shell, charts, tables, forms, modals, toasts
  lib/                   # server logic: auth, api helpers, validation, links, metadata,
                         # health checks, url safety, analytics, device detection
tests/                   # Vitest unit tests
docs/                    # API reference, database reference, testing report, defence guide
```

## 7. How the pieces fit together

**Create a link** → `POST /api/links` validates the URL, generates a unique slug, stores the row,
writes an activity log entry, then in the background fetches the page for metadata and runs the
first health check. The response is sent immediately, so the form never waits on a slow website.

**Follow a short link** → `GET /s/:slug` looks up the link, writes one `Click` row (device, referrer
host, hashed IP, bot flag), increments `Link.clickCount` for humans, and returns a 307 redirect.
It renders no HTML, so it stays fast.

**Analytics** → clicks are grouped per local calendar day in `lib/analytics.ts`; unique visitors are
the number of distinct `ipHash` values, which is why the raw IP is never stored.

**Health checks** → `lib/health.ts` tries `HEAD`, falls back to `GET` when the server refuses HEAD,
and maps the result: 2xx → `HEALTHY`, 3xx → `REDIRECT`, 4xx/5xx/timeout → `BROKEN`.

## 8. Security decisions (worth explaining in the defence)

- **Passwords** are hashed with bcrypt (cost 10). The hash is never returned by any endpoint.
- **Sessions** are signed JWTs in an `httpOnly`, `sameSite=lax`, `secure`-in-production cookie, so
  JavaScript cannot read the token. Every request re-reads the user from the database, so
  deactivating an account takes effect immediately.
- **SSRF protection** (`lib/url-safety.ts`): the server fetches user-supplied URLs, so private and
  loopback addresses are blocked — including `169.254.169.254` (cloud metadata), `10/8`,
  `172.16/12`, `192.168/16`, `127/8`, IPv6 loopback and `.internal` hostnames. Redirects are
  followed **manually** and each hop is re-checked.
- **Ownership checks** on every link, collection and tag query: a user can never read or edit
  another user's rows, even by guessing an id.
- **Admin pages check the role themselves**, not only the layout, because Next renders a page and
  its layout in parallel.
- **Rate limits** on login (10 / 10 min), register (5 / 10 min), link creation (30 / min), health
  checks (20 / min) and reports (5 / hour) per IP. In-memory, so best effort on serverless.
- **Validation** with Zod on every write endpoint; slugs are checked against a reserved list so a
  short code can never shadow a real route (`/api`, `/admin`, …).
- **No raw IPs** are stored: `hashIp()` keeps a salted SHA-256 prefix that changes every day.
- **Login and forgot-password never reveal whether an email exists.**

## 9. Known limitations (honest list)

- **No email provider is connected yet.** `forgot-password` creates the reset token and returns the
  link in the response when `NODE_ENV !== "production"` or `SHOW_RESET_LINK=true`; otherwise it is
  only created. Wiring a provider (Resend, Brevo, SMTP) is one function in
  `src/app/api/auth/forgot-password/route.ts`.
- **Rate limiting is in-memory**, so on serverless it applies per instance. A production version
  would use Redis.
- **Custom domains** are out of scope (same decision as the Day 1 document).
- **No email verification**, no OAuth login, no team workspaces.
- **The cron job** checks at most 25 stale links per run; a bigger platform would use a queue.
- **Charts are custom SVG**, so they do not zoom or export like a charting library.

## 10. Docs

- [`docs/API.md`](docs/API.md) — every endpoint with method, auth and an example
- [`docs/DATABASE.md`](docs/DATABASE.md) — tables, columns, relations, indexes and the DDL
- [`docs/TESTING.md`](docs/TESTING.md) — what is tested, the results, and the manual smoke test
- [`docs/defense-guide-ar.md`](docs/defense-guide-ar.md) — شرح عربي لكل جزء، للتحضير للمناقشة
