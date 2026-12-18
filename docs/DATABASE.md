# LinkScope — database reference

PostgreSQL, modelled with Prisma (`prisma/schema.prisma`). Ten tables, four enums.

## Why a relational database

Clicks and health checks grow without limit and are queried per link and per day; users, links,
collections and tags have real relationships that must stay consistent (a deleted user must not
leave orphan links). PostgreSQL gives foreign keys, transactions and indexes for exactly that
shape of data.

## Entity overview

```
User 1───N Link 1───N Click
 │          │ 1───N HealthCheck
 │          │ 1───N LinkTag N───1 Tag
 │          └──1 Report (one per link)
 ├───N Collection 1───N Link
 ├───N PasswordResetToken
 └───N ActivityLog
```

## Tables

### User
| Column | Type | Notes |
| --- | --- | --- |
| id | text (cuid) | primary key |
| name | text | 2–80 chars |
| email | text | **unique**, stored lower-case |
| passwordHash | text | bcrypt, cost 10; never returned by the API |
| role | enum `Role` | `USER` \| `ADMIN`, default `USER` |
| isActive | boolean | `false` blocks login and invalidates existing sessions |
| createdAt / updatedAt | timestamp | |

Index: `createdAt` (admin lists, signup charts).

### PasswordResetToken
| Column | Type | Notes |
| --- | --- | --- |
| id | text | primary key |
| userId | text | → `User.id`, cascade delete |
| tokenHash | text | **unique**, SHA-256 of the token (the raw token is never stored) |
| expiresAt | timestamp | 30 minutes after creation |
| usedAt | timestamp? | set when used; a used token cannot be reused |
| createdAt | timestamp | |

Index: `userId`. Requesting a new token marks all older unused tokens as used.

### Collection
| Column | Type | Notes |
| --- | --- | --- |
| id | text | primary key |
| userId | text | → `User.id`, cascade delete |
| name | text | unique **per user** (`@@unique([userId, name])`) |
| slug | text | generated from the name |
| description | text? | |
| color | text | hex colour used in the UI |
| createdAt / updatedAt | timestamp | |

Index: `userId`.

### Tag
| Column | Type | Notes |
| --- | --- | --- |
| id | text | primary key |
| userId | text | → `User.id`, cascade delete |
| name | text | lower-case, unique per user |
| color | text | |
| createdAt | timestamp | |

Index: `userId`.

### Link
| Column | Type | Notes |
| --- | --- | --- |
| id | text | primary key |
| userId | text | → `User.id`, cascade delete |
| collectionId | text? | → `Collection.id`, **SET NULL** on delete (links survive) |
| slug | text | **unique**; the public short code |
| url | text | destination, normalised to http/https |
| title / description | text? | from the page's Open Graph tags |
| imageUrl / faviconUrl | text? | preview image and icon |
| notes | text? | private to the owner |
| isActive | boolean | `false` stops the redirect |
| clickCount | integer | denormalised counter (humans only) |
| status | enum `LinkStatus` | `UNKNOWN` \| `HEALTHY` \| `REDIRECT` \| `BROKEN` |
| lastStatusCode | integer? | HTTP code of the last check |
| lastCheckedAt | timestamp? | when the last check ran |
| lastCheckError | text? | timeout / DNS / network message |
| createdAt / updatedAt | timestamp | |

Indexes: `(userId, createdAt)` for the list, `(userId, collectionId)` for collection filters,
`(userId, status)` for the broken-link count.

### LinkTag (join table)
| Column | Type | Notes |
| --- | --- | --- |
| linkId | text | → `Link.id`, cascade delete |
| tagId | text | → `Tag.id`, cascade delete |

Composite primary key `(linkId, tagId)`; index on `tagId` for "all links with this tag".

### Click
| Column | Type | Notes |
| --- | --- | --- |
| id | serial | auto-increment (fast inserts, no meaning for the client) |
| linkId | text | → `Link.id`, cascade delete |
| clickedAt | timestamp | default `now()` |
| referrer | text? | **hostname only** (`google.com`), not the full URL |
| userAgent | text? | truncated to 300 chars |
| device | enum `DeviceType` | `DESKTOP` \| `MOBILE` \| `TABLET` \| `BOT` \| `UNKNOWN` |
| country | text? | two-letter code when available |
| ipHash | text? | salted SHA-256 prefix, daily salt — **no raw IP is stored** |
| isBot | boolean | bots are recorded but do not increment `clickCount` |

Indexes: `(linkId, clickedAt)` for per-link charts, `clickedAt` for platform-wide charts.

### HealthCheck
| Column | Type | Notes |
| --- | --- | --- |
| id | serial | |
| linkId | text | → `Link.id`, cascade delete |
| checkedAt | timestamp | |
| ok | boolean | `status !== BROKEN` |
| statusCode | integer? | null when the request failed |
| responseTimeMs | integer? | |
| error | text? | |

Index: `(linkId, checkedAt)`.

### ActivityLog
| Column | Type | Notes |
| --- | --- | --- |
| id | serial | |
| userId | text? | → `User.id`, **SET NULL** (the log outlives the account) |
| actorEmail | text | copied so the entry still reads well |
| action | text | `link.created`, `user.logged_in`, `admin.user_updated`, … |
| entityType / entityId | text / text? | what was touched |
| meta | jsonb | small extra payload |
| createdAt | timestamp | |

Indexes: `createdAt`, `userId`.

### Report
| Column | Type | Notes |
| --- | --- | --- |
| id | serial | |
| linkId | text | → `Link.id`, **unique** (one report per link), cascade delete |
| userId | text | → `User.id`, cascade delete |
| reason | text | 5–300 chars |
| status | enum `ReportStatus` | `OPEN` \| `REVIEWING` \| `RESOLVED` |
| createdAt / resolvedAt | timestamp | |

Index: `status` (the moderation queue).

## Design decisions

1. **`clickCount` next to the `Click` table.** Counting rows on every dashboard render would get
   slower as clicks grow. The counter is incremented in the same transaction as the click row, and
   the raw table stays the source of truth (it can rebuild the counter).
2. **Hashed IP instead of the address.** `ipHash = sha256(secret + day + ip)` gives "unique visitors
   per day" without keeping personal data. The daily salt also stops long-term tracking.
3. **`SET NULL` for collections and activity authors.** Deleting a folder must not delete links;
   deleting a user must not erase the audit trail.
4. **Status on the link, history in `HealthCheck`.** The dashboard reads one column; the detail page
   reads the last few rows for the history table.
5. **Enums for the closed sets** (`Role`, `LinkStatus`, `DeviceType`, `ReportStatus`) so the database
   itself rejects typos.
6. **cuid for public ids, serial for event rows.** cids are safe to expose in URLs; event rows are
   never addressed individually, so a plain integer is cheaper.

## Full DDL

The exact SQL Prisma generates for this schema (also what `npx prisma db push` applies):

```sql
-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "LinkStatus" AS ENUM ('UNKNOWN', 'HEALTHY', 'REDIRECT', 'BROKEN');

-- CreateEnum
CREATE TYPE "DeviceType" AS ENUM ('DESKTOP', 'MOBILE', 'TABLET', 'BOT', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'REVIEWING', 'RESOLVED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Collection" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT NOT NULL DEFAULT '#6366f1',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#8b5cf6',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Link" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "collectionId" TEXT,
    "slug" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT,
    "description" TEXT,
    "imageUrl" TEXT,
    "faviconUrl" TEXT,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "clickCount" INTEGER NOT NULL DEFAULT 0,
    "status" "LinkStatus" NOT NULL DEFAULT 'UNKNOWN',
    "lastStatusCode" INTEGER,
    "lastCheckedAt" TIMESTAMP(3),
    "lastCheckError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Link_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LinkTag" (
    "linkId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "LinkTag_pkey" PRIMARY KEY ("linkId","tagId")
);

-- CreateTable
CREATE TABLE "Click" (
    "id" SERIAL NOT NULL,
    "linkId" TEXT NOT NULL,
    "clickedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "referrer" TEXT,
    "userAgent" TEXT,
    "device" "DeviceType" NOT NULL DEFAULT 'UNKNOWN',
    "country" TEXT,
    "ipHash" TEXT,
    "isBot" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Click_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HealthCheck" (
    "id" SERIAL NOT NULL,
    "linkId" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ok" BOOLEAN NOT NULL,
    "statusCode" INTEGER,
    "responseTimeMs" INTEGER,
    "error" TEXT,

    CONSTRAINT "HealthCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" SERIAL NOT NULL,
    "userId" TEXT,
    "actorEmail" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" SERIAL NOT NULL,
    "linkId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordResetToken_userId_idx" ON "PasswordResetToken"("userId");

-- CreateIndex
CREATE INDEX "Collection_userId_idx" ON "Collection"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Collection_userId_name_key" ON "Collection"("userId", "name");

-- CreateIndex
CREATE INDEX "Tag_userId_idx" ON "Tag"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_userId_name_key" ON "Tag"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Link_slug_key" ON "Link"("slug");

-- CreateIndex
CREATE INDEX "Link_userId_createdAt_idx" ON "Link"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Link_userId_collectionId_idx" ON "Link"("userId", "collectionId");

-- CreateIndex
CREATE INDEX "Link_userId_status_idx" ON "Link"("userId", "status");

-- CreateIndex
CREATE INDEX "LinkTag_tagId_idx" ON "LinkTag"("tagId");

-- CreateIndex
CREATE INDEX "Click_linkId_clickedAt_idx" ON "Click"("linkId", "clickedAt");

-- CreateIndex
CREATE INDEX "Click_clickedAt_idx" ON "Click"("clickedAt");

-- CreateIndex
CREATE INDEX "HealthCheck_linkId_checkedAt_idx" ON "HealthCheck"("linkId", "checkedAt");

-- CreateIndex
CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX "ActivityLog_userId_idx" ON "ActivityLog"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Report_linkId_key" ON "Report"("linkId");

-- CreateIndex
CREATE INDEX "Report_status_idx" ON "Report"("status");

-- AddForeignKey
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Collection" ADD CONSTRAINT "Collection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tag" ADD CONSTRAINT "Tag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Link" ADD CONSTRAINT "Link_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Link" ADD CONSTRAINT "Link_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LinkTag" ADD CONSTRAINT "LinkTag_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LinkTag" ADD CONSTRAINT "LinkTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Click" ADD CONSTRAINT "Click_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HealthCheck" ADD CONSTRAINT "HealthCheck_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityLog" ADD CONSTRAINT "ActivityLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```
