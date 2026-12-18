import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getUserFromRequest } from "./auth";

/** An error we deliberately show to the client, with an HTTP status. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

/** Wrap a route handler so thrown errors become clean JSON responses. */
export function handler<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof ApiError) return fail(error.message, error.status);
      if (error instanceof ZodError) {
        return fail(error.issues[0]?.message ?? "Invalid input", 422, {
          issues: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        });
      }
      console.error("[api] unhandled error:", error);
      const message = error instanceof Error ? error.message : "Unexpected server error";
      return fail(message, 500);
    }
  };
}

export async function requireUser(req: Request) {
  const user = await getUserFromRequest(req);
  if (!user) throw new ApiError("You must be signed in", 401);
  return user;
}

export async function requireAdmin(req: Request) {
  const user = await requireUser(req);
  if (user.role !== "ADMIN") throw new ApiError("Admin access required", 403);
  return user;
}

/** Client IP for rate limiting. Never stored with personal data. */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

// ---------------------------------------------------------------------------
// Very small in-memory rate limiter.
// It is intentionally simple: a Map of "key -> timestamps". On a single server
// (local dev, one Vercel instance) it stops brute force and spam. On serverless
// it is best effort, because each instance has its own memory. A production
// deployment would move these counters to Redis or the database.
// ---------------------------------------------------------------------------
type Bucket = { hits: number[]; };
const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  bucket.hits.push(now);
  buckets.set(key, bucket);

  // Keep the map from growing forever.
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) {
      if (b.hits.every((t) => now - t > windowMs)) buckets.delete(k);
    }
  }

  const allowed = bucket.hits.length <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - bucket.hits.length),
    retryAfterSeconds: Math.ceil(windowMs / 1000),
  };
}

export function enforceRateLimit(req: Request, name: string, limit: number, windowMs: number) {
  const { allowed, retryAfterSeconds } = rateLimit(`${name}:${clientIp(req)}`, limit, windowMs);
  if (!allowed) {
    throw new ApiError(`Too many requests. Try again in ${retryAfterSeconds} seconds.`, 429);
  }
}

/** Turn "?page=2&limit=20" into safe numbers. */
export function pagination(searchParams: URLSearchParams, defaultLimit = 10, maxLimit = 50) {
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number(searchParams.get("limit") ?? defaultLimit) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}
