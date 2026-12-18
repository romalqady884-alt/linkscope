# LinkScope — REST API reference

Base URL: `http://localhost:3000` in development, `https://your-project.vercel.app` in production.

## Conventions

- **Format**: JSON in, JSON out. Send `content-type: application/json` on writes.
- **Auth**: the session is a signed cookie (`linkscope_session`, httpOnly). Log in once and the
  browser sends it automatically; with `curl` use `-c cookies.txt` then `-b cookies.txt`.
- **Errors**: `{ "error": "message" }` with a 4xx/5xx status. Validation errors add
  `"issues": [{ "path": "url", "message": "..." }]`.
- **Pagination**: `?page=1&limit=10` → `"pagination": { "page", "limit", "total", "pages" }`.
  `limit` is capped at 50 (100 on admin lists).
- **Auth levels**: `public` (no session), `user` (any signed-in account), `admin` (role `ADMIN`),
  `cron` (secret header instead of a session).

---

## Auth

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | Create an account and sign in. Body: `name`, `email`, `password` |
| POST | `/api/auth/login` | public | Sign in. Body: `email`, `password` |
| POST | `/api/auth/logout` | user | Clear the session cookie |
| GET | `/api/auth/me` | user | The signed-in user |
| PATCH | `/api/auth/profile` | user | Change `name`, or `currentPassword` + `newPassword` |
| POST | `/api/auth/forgot-password` | public | Create a single-use reset token. Body: `email` |
| POST | `/api/auth/reset-password` | public | Finish the reset. Body: `token`, `password` |

```bash
# register
curl -c cookies.txt -X POST http://localhost:3000/api/auth/register \
  -H 'content-type: application/json' \
  -d '{"name":"Mona","email":"mona@example.com","password":"Mona1234"}'

# login
curl -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"demo@linkscope.app","password":"Demo1234"}'
```

Password rules: 8–72 characters, at least one letter and one number.
Login and forgot-password always answer the same way, so they never reveal whether an email exists.

---

## Links

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/links` | user | List my links. Query: `q`, `status`, `collectionId`, `tag`, `sort`, `page`, `limit` |
| POST | `/api/links` | user | Create a link. Body: `url`, `slug?`, `title?`, `description?`, `notes?`, `collectionId?`, `tags?` |
| GET | `/api/links/:id` | user | One link with collection and tags |
| PATCH | `/api/links/:id` | user | Update any field, including `isActive` |
| DELETE | `/api/links/:id` | user | Delete the link (clicks and checks go with it) |
| POST | `/api/links/:id/check` | user | Run a health check now |
| GET | `/api/links/:id/qr` | user | QR code as a PNG data URL |
| GET | `/api/links/:id/analytics` | user | Per-link analytics. Query: `range=7d\|30d\|90d` |

`sort` accepts `newest` (default), `oldest`, `clicks`, `title`, `checked`.

```bash
# create
curl -b cookies.txt -X POST http://localhost:3000/api/links \
  -H 'content-type: application/json' \
  -d '{"url":"https://nextjs.org/docs","title":"Next.js docs","tags":["docs","work"]}'

# response 201
{
  "link": {
    "id": "cmx...",
    "slug": "nextjs-docs",
    "url": "https://nextjs.org/docs",
    "shortUrl": "http://localhost:3000/s/nextjs-docs",
    "status": "UNKNOWN",
    "clickCount": 0,
    "collection": null,
    "tags": [{ "id": "cmx...", "name": "docs", "color": "#8b5cf6" }]
  }
}
```

The preview metadata and the first health check run **after** the response, so the request stays
fast. Refresh the link a second later to see `title`, `imageUrl` and `status` filled in.

```bash
# health check
curl -b cookies.txt -X POST http://localhost:3000/api/links/<id>/check
# { "result": { "ok": true, "statusCode": 200, "responseTimeMs": 184, "status": "HEALTHY", "error": null } }
```

---

## Collections and tags

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/collections` | user | My collections with `linkCount` |
| POST | `/api/collections` | user | Create. Body: `name`, `description?`, `color?` |
| PATCH | `/api/collections/:id` | user | Rename / recolour |
| DELETE | `/api/collections/:id` | user | Delete; the links inside are kept |
| GET | `/api/tags` | user | My tags with `linkCount` |
| POST | `/api/tags` | user | Create a tag (idempotent by name) |
| DELETE | `/api/tags/:id` | user | Delete a tag and detach it from links |

---

## Analytics

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/analytics/overview` | user | Account totals, daily series, devices, referrers, countries, top links, activity |

```bash
curl -b cookies.txt "http://localhost:3000/api/analytics/overview?range=30d"
```

```json
{
  "range": "30d",
  "totals": { "links": 9, "collections": 2, "clicks": 507, "previousClicks": 0,
              "change": 100, "uniqueVisitors": 17, "healthy": 6, "broken": 2 },
  "daily": [{ "date": "2026-11-19", "label": "11/19", "clicks": 12 }],
  "devices": [{ "name": "MOBILE", "count": 180 }],
  "referrers": [{ "name": "google.com", "count": 96 }],
  "countries": [{ "name": "EG", "count": 140 }],
  "topLinks": [{ "id": "cmx...", "slug": "nextjs", "title": "Next.js Documentation", "clickCount": 128, "status": "HEALTHY" }],
  "activity": [{ "id": 12, "action": "link.created", "entityType": "link", "createdAt": "2026-12-18T10:00:00.000Z" }]
}
```

---

## Reports

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/reports` | user | Flag a link. Body: `linkId`, `reason` (5–300 chars) |

---

## Admin

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/admin/overview` | admin | Platform totals, 14-day chart, top links, recent activity |
| GET | `/api/admin/users` | admin | All accounts. Query: `q`, `page`, `limit` |
| PATCH | `/api/admin/users/:id` | admin | Body: `role` and/or `isActive` (not your own account) |
| GET | `/api/admin/links` | admin | All links with owners. Query: `q`, `status`, `sort`, `page` |
| GET | `/api/admin/reports` | admin | Moderation queue. Query: `status`, `page` |
| PATCH | `/api/admin/reports/:id` | admin | Body: `status` = `OPEN` \| `REVIEWING` \| `RESOLVED` |

---

## Cron / background job

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/cron/health` | cron | Re-check up to 25 links not checked in 24h; log status changes |

Auth is the `CRON_SECRET` value, sent either as `x-cron-secret: <secret>` or
`Authorization: Bearer <secret>`. Without it the endpoint answers `401`.

```bash
curl -H "x-cron-secret: local-cron-secret" http://localhost:3000/api/cron/health
# { "checked": 2, "healthy": 1, "broken": 1, "changed": [] }
```

---

## Public short link (not an API route)

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/s/:slug` | public | Record the click, then 307-redirect to the destination |

Disabled or unknown slugs redirect to `/link-unavailable` instead of erroring.

---

## Status codes used

| Code | When |
| --- | --- |
| 200 | Read or update succeeded |
| 201 | Created (register, link, collection, tag, report) |
| 307 | Short-link redirect |
| 400 | Bad request (nothing to update, expired reset token) |
| 401 | Not signed in, or wrong credentials |
| 403 | Signed in but not allowed (admin route, deactivated account, wrong current password) |
| 404 | Row does not exist or belongs to someone else |
| 409 | Conflict (email already registered, short code already taken) |
| 422 | Validation failed |
| 429 | Rate limited |
| 500 | Unexpected server error |
