export type Range = "7d" | "30d" | "90d";

export function rangeToDays(range: string | null | undefined): number {
  if (range === "7d") return 7;
  if (range === "90d") return 90;
  return 30; // default
}

/** Midnight (local) `days - 1` days ago, so today is always included. */
export function rangeStart(days: number, now = new Date()): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  return start;
}

export type DailyPoint = { date: string; label: string; clicks: number };

/** Local calendar day as YYYY-MM-DD. Using local parts (not toISOString) keeps
 *  the buckets and the click timestamps in the same timezone. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Turn click rows into one point per day, including days with zero clicks. */
export function buildDailySeries(
  clicks: { clickedAt: Date }[],
  days: number,
  now = new Date(),
): DailyPoint[] {
  const buckets = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (days - 1 - i));
    buckets.set(dayKey(d), 0);
  }
  for (const click of clicks) {
    const key = dayKey(new Date(click.clickedAt));
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()].map(([date, clicks]) => ({
    date,
    label: date.slice(5).replace("-", "/"), // MM/DD
    clicks,
  }));
}

/** Count rows by a string key and return the biggest first. */
export function countBy<T>(rows: T[], key: (row: T) => string | null | undefined, limit = 5) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = key(row) || "unknown";
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/** Percentage change between two periods, rounded. */
export function percentChange(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Math.round(((current - previous) / previous) * 100);
}

/** Unique visitors = distinct ipHash values among non-bot clicks. */
export function uniqueVisitors(clicks: { ipHash: string | null; isBot: boolean }[]): number {
  return new Set(clicks.filter((c) => !c.isBot && c.ipHash).map((c) => c.ipHash)).size;
}
