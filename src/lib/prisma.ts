import { PrismaClient } from "@prisma/client";

// Next.js reloads modules on every edit in development, which would create a new
// database connection each time. We cache the client on globalThis so the dev
// server keeps one pool. In production a single client is created normally.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
