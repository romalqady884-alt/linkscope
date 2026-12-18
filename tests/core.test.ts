import { describe, expect, it } from "vitest";
import { slugify, randomCode, isValidSlug, uniqueSlug } from "@/lib/slug";
import { classifyStatus } from "@/lib/health";
import { detectDevice, hashIp, isBot, referrerHost } from "@/lib/device";
import { buildDailySeries, countBy, percentChange, rangeToDays, uniqueVisitors } from "@/lib/analytics";
import { passwordProblem } from "@/lib/password";

describe("slug", () => {
  it("turns a title into a URL-safe code", () => {
    expect(slugify("My Launch Page!")).toBe("my-launch-page");
    expect(slugify("  Spaces   and---dashes  ")).toBe("spaces-and-dashes");
    expect(slugify("عربي")).toBe("link"); // non-latin input falls back
    expect(slugify("")).toBe("link");
  });

  it("truncates very long titles", () => {
    expect(slugify("a".repeat(100)).length).toBe(40);
  });

  it("generates codes without ambiguous characters", () => {
    const code = randomCode(20);
    expect(code).toHaveLength(20);
    expect(code).not.toMatch(/[01lo]/);
  });

  it("accepts valid slugs and rejects reserved or malformed ones", () => {
    expect(isValidSlug("my-launch")).toBe(true);
    expect(isValidSlug("ab")).toBe(false); // too short
    expect(isValidSlug("-leading")).toBe(false);
    expect(isValidSlug("admin")).toBe(false); // reserved route
    expect(isValidSlug("Has Space")).toBe(false);
  });

  it("falls back to a suffix when the preferred slug is taken", async () => {
    const taken = new Set(["taken"]);
    const result = await uniqueSlug("taken", async (slug) => taken.has(slug));
    expect(result).not.toBe("taken");
    expect(result.startsWith("taken-")).toBe(true);
  });
});

describe("health status classification", () => {
  it("maps HTTP codes to the four UI states", () => {
    expect(classifyStatus(200)).toBe("HEALTHY");
    expect(classifyStatus(204)).toBe("HEALTHY");
    expect(classifyStatus(301)).toBe("REDIRECT");
    expect(classifyStatus(404)).toBe("BROKEN");
    expect(classifyStatus(500)).toBe("BROKEN");
    expect(classifyStatus(null)).toBe("BROKEN"); // network error
  });
});

describe("device detection", () => {
  it("recognises bots", () => {
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("curl/8.0")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(isBot("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")).toBe(false);
  });

  it("classifies common user agents", () => {
    expect(detectDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)")).toBe("MOBILE");
    expect(detectDevice("Mozilla/5.0 (iPad; CPU OS 16_0)")).toBe("TABLET");
    expect(detectDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")).toBe("DESKTOP");
    expect(detectDevice("Slackbot-LinkExpanding")).toBe("BOT");
  });

  it("hashes IPs so the raw address is never stored", () => {
    const hash = hashIp("203.0.113.9");
    expect(hash).toHaveLength(32);
    expect(hash).not.toContain("203.0.113");
    expect(hashIp("203.0.113.9")).toBe(hash); // stable within the same day
    expect(hashIp("203.0.113.9", new Date("2020-01-01"))).not.toBe(hash); // daily salt
  });

  it("reduces referrers to a hostname", () => {
    expect(referrerHost("https://www.google.com/search?q=x")).toBe("google.com");
    expect(referrerHost(null)).toBeNull();
    expect(referrerHost("not a url")).toBeNull();
  });
});

describe("analytics helpers", () => {
  const now = new Date("2026-03-10T12:00:00.000Z");

  it("builds one bucket per day, including empty days", () => {
    const clicks = [
      { clickedAt: new Date("2026-03-10T09:00:00.000Z") },
      { clickedAt: new Date("2026-03-10T10:00:00.000Z") },
      { clickedAt: new Date("2026-03-08T10:00:00.000Z") },
    ];
    const series = buildDailySeries(clicks, 7, now);
    expect(series).toHaveLength(7);
    expect(series.at(-1)?.clicks).toBe(2); // today
    expect(series.reduce((sum, point) => sum + point.clicks, 0)).toBe(3);
  });

  it("ignores clicks outside the window", () => {
    const series = buildDailySeries([{ clickedAt: new Date("2020-01-01T00:00:00.000Z") }], 7, now);
    expect(series.reduce((sum, point) => sum + point.clicks, 0)).toBe(0);
  });

  it("counts and sorts by frequency", () => {
    const rows = [{ d: "MOBILE" }, { d: "MOBILE" }, { d: "DESKTOP" }];
    expect(countBy(rows, (r) => r.d)).toEqual([
      { name: "MOBILE", count: 2 },
      { name: "DESKTOP", count: 1 },
    ]);
  });

  it("computes percentage change and unique visitors", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(5, 0)).toBe(100);
    expect(percentChange(0, 0)).toBe(0);

    const clicks = [
      { ipHash: "a", isBot: false },
      { ipHash: "a", isBot: false },
      { ipHash: "b", isBot: false },
      { ipHash: "c", isBot: true }, // bots do not count as visitors
    ];
    expect(uniqueVisitors(clicks)).toBe(2);
  });

  it("maps ranges to day counts", () => {
    expect(rangeToDays("7d")).toBe(7);
    expect(rangeToDays("90d")).toBe(90);
    expect(rangeToDays("nonsense")).toBe(30);
  });
});

describe("password rules", () => {
  it("rejects weak passwords and accepts a normal one", () => {
    expect(passwordProblem("short")).toMatch(/8 characters/);
    expect(passwordProblem("alllettersonly")).toMatch(/number/);
    expect(passwordProblem("12345678")).toMatch(/letter/);
    expect(passwordProblem("Demo1234")).toBeNull();
  });
});
