// Seed script — fills the database with two demo accounts and realistic data so
// the dashboard is not empty on first login.
// Run with:  npm run db:seed
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

const REFERRERS = ["google.com", "linkedin.com", "x.com", "instagram.com", "facebook.com", null];
const DEVICES = ["DESKTOP", "MOBILE", "MOBILE", "TABLET", "BOT"];
const COUNTRIES = ["EG", "SA", "AE", "US", "DE", "GB"];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function clicksFor(linkId, count) {
  const rows = [];
  for (let i = 0; i < count; i++) {
    // Weight recent days a little higher so the chart shows an upward trend.
    const daysAgo = Math.floor(Math.pow(Math.random(), 1.4) * 29);
    const clickedAt = new Date(now - daysAgo * DAY - Math.floor(Math.random() * DAY));
    const device = pick(DEVICES);
    rows.push({
      linkId,
      clickedAt,
      referrer: pick(REFERRERS),
      userAgent: device === "MOBILE" ? "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)" : "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      device,
      country: pick(COUNTRIES),
      ipHash: `seed-${i % 17}-${linkId.slice(0, 4)}`,
      isBot: device === "BOT",
    });
  }
  return rows;
}

async function main() {
  console.log("Clearing existing data...");
  await prisma.click.deleteMany();
  await prisma.healthCheck.deleteMany();
  await prisma.linkTag.deleteMany();
  await prisma.report.deleteMany();
  await prisma.link.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await bcrypt.hash("Admin1234", 10);
  const demoPassword = await bcrypt.hash("Demo1234", 10);

  const admin = await prisma.user.create({
    data: { name: "Romaysaa Hassan", email: "admin@linkscope.app", passwordHash: adminPassword, role: "ADMIN" },
  });
  const demo = await prisma.user.create({
    data: { name: "Demo User", email: "demo@linkscope.app", passwordHash: demoPassword, role: "USER" },
  });
  const sara = await prisma.user.create({
    data: { name: "Sara Mahmoud", email: "sara@example.com", passwordHash: demoPassword, role: "USER" },
  });

  const work = await prisma.collection.create({
    data: { userId: demo.id, name: "Work", slug: "work", description: "Docs and tools I use every day", color: "#6366f1" },
  });
  const learning = await prisma.collection.create({
    data: { userId: demo.id, name: "Learning", slug: "learning", description: "Courses and tutorials", color: "#10b981" },
  });
  const adminCollection = await prisma.collection.create({
    data: { userId: admin.id, name: "Team", slug: "team", description: "Links for the team challenge", color: "#f97316" },
  });

  const tagNames = [
    ["docs", "#0ea5e9"],
    ["design", "#ec4899"],
    ["tools", "#8b5cf6"],
    ["reading", "#f97316"],
  ];
  const tags = {};
  for (const [name, color] of tagNames) {
    tags[name] = await prisma.tag.create({ data: { userId: demo.id, name, color } });
  }

  const links = [
    { slug: "nextjs", url: "https://nextjs.org/docs", title: "Next.js Documentation", description: "The React framework for the web — routing, rendering and deployment docs.", collectionId: work.id, tags: ["docs", "tools"], clicks: 128, status: "HEALTHY", code: 200 },
    { slug: "tailwind", url: "https://tailwindcss.com/docs", title: "Tailwind CSS Docs", description: "Utility-first CSS framework documentation and examples.", collectionId: work.id, tags: ["docs", "design"], clicks: 96, status: "HEALTHY", code: 200 },
    { slug: "prisma", url: "https://www.prisma.io/docs", title: "Prisma ORM Documentation", description: "Type-safe database access for Node.js and TypeScript.", collectionId: work.id, tags: ["docs"], clicks: 74, status: "HEALTHY", code: 200 },
    { slug: "neon", url: "https://neon.com/docs", title: "Neon Postgres Docs", description: "Serverless PostgreSQL with branching and scale to zero.", collectionId: work.id, tags: ["tools"], clicks: 51, status: "HEALTHY", code: 200 },
    { slug: "mdn-http", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP", title: "MDN — HTTP reference", description: "Everything about HTTP methods, headers and status codes.", collectionId: learning.id, tags: ["docs", "reading"], clicks: 63, status: "HEALTHY", code: 200 },
    { slug: "react", url: "https://react.dev/learn", title: "React — Learn", description: "Official React tutorial: components, state and effects.", collectionId: learning.id, tags: ["reading"], clicks: 45, status: "HEALTHY", code: 200 },
    { slug: "vercel-docs", url: "https://vercel.com/docs", title: "Vercel Documentation", description: "Deploy, environment variables and cron jobs.", collectionId: work.id, tags: ["docs", "tools"], clicks: 38, status: "REDIRECT", code: 308 },
    { slug: "old-portfolio", url: "https://example.com/old-portfolio-page", title: "Old portfolio (moved)", description: "This page was removed after the redesign.", collectionId: null, tags: [], clicks: 12, status: "BROKEN", code: 404, error: "404 Not Found" },
  ];

  const created = [];
  for (const item of links) {
    const link = await prisma.link.create({
      data: {
        userId: demo.id,
        collectionId: item.collectionId,
        slug: item.slug,
        url: item.url,
        title: item.title,
        description: item.description,
        faviconUrl: null,
        clickCount: item.clicks,
        status: item.status,
        lastStatusCode: item.code,
        lastCheckedAt: new Date(now - Math.random() * DAY),
        lastCheckError: item.error ?? null,
        tags: { create: item.tags.map((t) => ({ tagId: tags[t].id })) },
      },
    });
    created.push(link);

    await prisma.click.createMany({ data: clicksFor(link.id, item.clicks) });
    await prisma.healthCheck.createMany({
      data: [0, 1, 2].map((i) => ({
        linkId: link.id,
        checkedAt: new Date(now - i * DAY),
        ok: item.status !== "BROKEN",
        statusCode: item.code,
        responseTimeMs: 120 + Math.floor(Math.random() * 400),
        error: i === 0 ? item.error ?? null : null,
      })),
    });
  }

  const teamLink = await prisma.link.create({
    data: {
      userId: admin.id,
      collectionId: adminCollection.id,
      slug: "challenge-brief",
      url: "https://github.com/topics/hackathon",
      title: "Team challenge brief",
      description: "The 5-day LinkScope brief and grading rubric.",
      clickCount: 23,
      status: "HEALTHY",
      lastStatusCode: 200,
      lastCheckedAt: new Date(now - 2 * 60 * 60 * 1000),
    },
  });
  await prisma.click.createMany({ data: clicksFor(teamLink.id, 23) });

  await prisma.report.create({
    data: {
      linkId: created[7].id, // the broken portfolio link
      userId: sara.id,
      reason: "This link returns a 404, it looks dead.",
      status: "OPEN",
    },
  });

  await prisma.activityLog.createMany({
    data: [
      { userId: demo.id, actorEmail: demo.email, action: "link.created", entityType: "link", entityId: created[0].id, meta: { slug: "nextjs" } },
      { userId: demo.id, actorEmail: demo.email, action: "link.created", entityType: "link", entityId: created[1].id, meta: { slug: "tailwind" } },
      { userId: admin.id, actorEmail: admin.email, action: "user.registered", entityType: "user", entityId: sara.id, meta: {} },
      { userId: admin.id, actorEmail: admin.email, action: "health.checked", entityType: "link", entityId: teamLink.id, meta: { status: "HEALTHY" } },
    ],
  });

  console.log(`Seed finished: 3 users, ${created.length + 1} links, ${links.reduce((s, l) => s + l.clicks, 0) + 23} clicks.`);
  console.log("Admin login: admin@linkscope.app / Admin1234");
  console.log("User login:  demo@linkscope.app / Demo1234");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
