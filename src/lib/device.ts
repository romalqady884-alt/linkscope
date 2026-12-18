import { createHash } from "node:crypto";
import type { DeviceType } from "@prisma/client";

const BOT_PATTERN =
  /bot|crawler|spider|curl|wget|python-requests|headlesschrome|facebookexternalhit|slackbot|telegrambot|whatsapp|discordbot|preview/i;

export function isBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return true; // no user agent at all is almost always a bot
  return BOT_PATTERN.test(userAgent);
}

export function detectDevice(userAgent: string | null | undefined): DeviceType {
  const ua = userAgent ?? "";
  if (isBot(ua)) return "BOT";
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return "TABLET";
  if (/Mobi|Android|iPhone|iPod|Windows Phone|BlackBerry/i.test(ua)) return "MOBILE";
  if (/Windows NT|Macintosh|X11|CrOS|Linux/i.test(ua)) return "DESKTOP";
  return "UNKNOWN";
}

/** One-way hash of an IP address: lets us count unique visitors without storing
 *  the address itself. The daily salt means the same visitor cannot be followed
 *  across days. */
export function hashIp(ip: string | null | undefined, day = new Date()): string | null {
  if (!ip) return null;
  const salt = process.env.AUTH_SECRET ?? "linkscope";
  const dayKey = day.toISOString().slice(0, 10);
  return createHash("sha256").update(`${salt}:${dayKey}:${ip}`).digest("hex").slice(0, 32);
}

/** Best-effort referrer host, so the dashboard can show "where clicks came from". */
export function referrerHost(referrer: string | null | undefined): string | null {
  if (!referrer) return null;
  try {
    return new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}
