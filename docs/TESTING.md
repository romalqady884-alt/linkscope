# LinkScope — testing report

Run everything below from the project root.

## 1. Commands and results

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | ✅ 0 errors |
| Production build | `npm run build` | ✅ compiled, 27 routes generated |
| Unit tests | `npm test` | ✅ **47 passed** (2 files, ~0.4 s) |
| Database schema | `npx prisma db push` | ✅ 10 tables + 4 enums created |

## 2. Unit tests (`tests/`)

Vitest, no browser needed — the tests import the same modules the app uses.

**`tests/core.test.ts` — 16 tests**

| Group | What is checked |
| --- | --- |
| `slug` | title → slug, spaces/dashes collapsed, non-latin fallback, 40-char limit, ambiguous characters removed from random codes, reserved words rejected (`admin`, `api`…), suffix added when a slug is taken |
| `classifyStatus` | 2xx → HEALTHY, 3xx → REDIRECT, 4xx/5xx/null → BROKEN |
| `device` | bot detection (Googlebot, curl, empty UA), mobile / tablet / desktop classification, IP hashing is stable within a day and changes across days, referrer reduced to a hostname |
| `analytics` | one bucket per day including empty days, clicks outside the window ignored, count-and-sort, percentage change, unique visitors ignore bots, range mapping |
| `passwordProblem` | too short, no letter, no number, valid password |

**`tests/security.test.ts` — 31 tests**

| Group | What is checked |
| --- | --- |
| `normalizeUrl` | adds `https://`, keeps http/https, rejects `javascript:`, `file:`, `data:`, rejects hostnames without a dot, rejects empty input |
| `isPrivateHost` | blocks `localhost`, `127.0.0.1`, `10/8`, `172.16/12`, `192.168/16`, `169.254.169.254` (cloud metadata), CGNAT, `::1`, `fd00::`, `fe80::`, IPv4-mapped IPv6, `.internal` / `.local`; allows public hosts and the ranges just outside the private blocks |
| `assertPublicUrl` | returns a URL for public destinations, throws for private ones |
| `safeImageUrl` | resolves relative paths, rejects private and non-http images |

## 3. Manual smoke test (against a running production build)

Started with `npm start` on a local PostgreSQL, then exercised with `curl`.

| # | Check | Expected | Observed |
| --- | --- | --- | --- |
| 1 | `GET /` landing | 200 | ✅ 200 |
| 2 | `GET /login` | 200 | ✅ 200 |
| 3 | `GET /dashboard` without a session | redirect to `/login` | ✅ 307 → `/login` |
| 4 | `POST /api/auth/login` (demo user) | 200 + cookie | ✅ 200, `role: USER` |
| 5 | `GET /api/auth/me` | 200 with the user | ✅ 200 |
| 6 | `GET /api/links?limit=3&sort=clicks` | 200, sorted | ✅ 200, 3 rows, total 8 |
| 7 | `POST /api/links` | 201 + generated slug | ✅ 201, slug `test-link` |
| 8 | `GET /api/links/:id` | 200 | ✅ 200 |
| 9 | `GET /api/links/:id/qr` | 200 + `data:image/png;base64,…` | ✅ 200 |
| 10 | `GET /api/links/:id/analytics?range=7d` | 200, 7 daily buckets | ✅ 200 |
| 11 | `PATCH /api/links/:id` | 200, field changed | ✅ 200 |
| 12 | `GET /s/:slug` | 307 to the destination | ✅ 307 → `https://nextjs.org/docs` |
| 13 | Click recorded | counter +1, referrer + device | ✅ `clickCount` 0 → 1, referrer `google.com`, device `DESKTOP` |
| 14 | Bot click | recorded, counter unchanged | ✅ device `BOT`, counter unchanged |
| 15 | Metadata extraction on a real page | title / description / image / favicon | ✅ "Next.js Docs", image ✅, favicon ✅ |
| 16 | Health check on a real page | 200 → HEALTHY | ✅ `HEALTHY`, HTTP 200 |
| 17 | Health check on a missing page | 404 → BROKEN | ✅ `BROKEN`, HTTP 404 |
| 18 | `GET /api/analytics/overview?range=30d` | 200 with totals | ✅ 200 |
| 19 | `GET /api/collections`, `/api/tags` | 200 with counts | ✅ 200 |
| 20 | `POST /api/auth/forgot-password` | 200 + token | ✅ 200, 64-char token |
| 21 | `POST /api/auth/reset-password` | 200, new password works | ✅ 200, new password → 200, old password → 401 |
| 22 | `POST /api/auth/register` | 201 | ✅ 201 |
| 23 | API without a cookie | 401 | ✅ 401 |
| 24 | Admin API as a normal user | 403 | ✅ 403 |
| 25 | `/admin` page as a normal user | redirect, no admin data in the HTML | ✅ no admin content in the response |
| 26 | Admin login + `/admin`, `/admin/users`, `/admin/links`, `/admin/reports` | 200 | ✅ all 200 |
| 27 | `GET /api/cron/health` without the secret | 401 | ✅ 401 |
| 28 | `GET /api/cron/health` with the secret | checks stale links | ✅ `{"checked":2,"healthy":1,"broken":1}` |
| 29 | Login rate limit (10 / 10 min) | 429 after the limit | ✅ `… 401 401 401 429 429` |

## 4. What is **not** covered (be honest about this in the defence)

- **No automated API tests.** The API was verified by hand (section 3). Adding `supertest`-style
  tests against a test database is the obvious next step.
- **No component or end-to-end tests** (no Playwright / Testing Library yet).
- **No load or performance testing.** The redirect route is designed to be cheap, but it has not
  been measured under load.
- **Email delivery is not tested** because no provider is connected yet.
- **The rate limiter** is in-memory, so the test above only proves the logic, not behaviour across
  several serverless instances.
