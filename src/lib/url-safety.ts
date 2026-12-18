// LinkScope fetches URLs that users give it (metadata + health checks). That is
// the classic SSRF risk: without a guard, a user could point us at
// http://169.254.169.254/ (cloud metadata) or http://localhost:5432 and use the
// server as a proxy into its own private network.
// This module is the single place that decides what we are allowed to fetch.

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata.goog",
  "instance-data",
]);

export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("URL is empty");
  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error("That does not look like a valid URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https links are supported");
  }
  if (!parsed.hostname.includes(".") && parsed.hostname !== "localhost") {
    throw new Error("The URL needs a domain name, for example example.com/page");
  }
  return parsed.toString();
}

/** True for loopback, link-local, private ranges and IPv6 equivalents. */
export function isPrivateHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();

  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) return true;
  if (/^0\./.test(host)) return true;

  // IPv4 literal
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // loopback
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a === 0) return true;
    if (a >= 224) return true; // multicast + reserved
    return false;
  }

  // IPv6 literal
  if (host === "::1" || host === "::") return true;
  if (/^f[cd][0-9a-f]{2}:/.test(host)) return true; // fc00::/7 unique-local
  if (/^fe80:/.test(host)) return true; // link-local
  if (host.startsWith("::ffff:")) return isPrivateHost(host.slice(7)); // IPv4-mapped

  return false;
}

/** Throws unless the URL is a public http(s) destination we are willing to fetch. */
export function assertPublicUrl(input: string): URL {
  const url = new URL(normalizeUrl(input));
  if (isPrivateHost(url.hostname)) {
    throw new Error("That address points inside a private network and cannot be fetched");
  }
  return url;
}

/** Only allow http(s) image URLs coming from a normal domain (used for previews). */
export function safeImageUrl(value: string | null | undefined, base?: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (isPrivateHost(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}
