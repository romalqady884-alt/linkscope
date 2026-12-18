import { assertPublicUrl, safeImageUrl } from "./url-safety";

export type PageMetadata = {
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  faviconUrl: string | null;
  siteName: string | null;
  finalUrl: string;
  statusCode: number | null;
};

const MAX_HTML_BYTES = 300_000; // never read more than ~300 KB of HTML
const TIMEOUT_MS = 7000;
const MAX_REDIRECTS = 3;

const UA =
  "Mozilla/5.0 (compatible; LinkScopeBot/1.0; +https://github.com/) metadata-preview";

/** fetch() that follows redirects itself, so every hop is checked against the SSRF guard. */
export async function safeFetch(
  rawUrl: string,
  init: RequestInit = {},
  maxRedirects = MAX_REDIRECTS,
): Promise<Response> {
  let current = assertPublicUrl(rawUrl).toString();

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(current, {
        ...init,
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml", ...(init.headers ?? {}) },
      });
    } finally {
      clearTimeout(timer);
    }

    const isRedirect = res.status >= 300 && res.status < 400;
    const location = res.headers.get("location");
    if (isRedirect && location) {
      const next = new URL(location, current).toString();
      assertPublicUrl(next); // throws if the redirect points at a private address
      current = next;
      continue;
    }
    return res;
  }
  throw new Error("Too many redirects");
}

async function readBodyCapped(res: Response, maxBytes = MAX_HTML_BYTES): Promise<string> {
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType && !contentType.includes("html") && !contentType.includes("xml")) return "";
  if (!res.body) return "";

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      size += value.byteLength;
    }
  }
  reader.cancel().catch(() => {});
  return new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks.map((c) => Buffer.from(c))));
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

/** Read <meta property="og:title" content="..."> in any attribute order. */
function metaContent(html: string, key: string): string | null {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, "i"),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) return decodeEntities(match[1]).trim() || null;
  }
  return null;
}

function clean(value: string | null, max = 300): string | null {
  if (!value) return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text ? text.slice(0, max) : null;
}

/**
 * Fetch a page and pull out its title, description, preview image and favicon.
 * Order of preference: Open Graph tags -> Twitter tags -> plain HTML tags.
 */
export async function extractMetadata(rawUrl: string): Promise<PageMetadata> {
  const base = assertPublicUrl(rawUrl);
  const res = await safeFetch(base.toString());
  const html = await readBodyCapped(res);
  const finalUrl = res.url || base.toString();

  const title =
    clean(metaContent(html, "og:title")) ??
    clean(metaContent(html, "twitter:title")) ??
    clean(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ? decodeEntities(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "") : null);

  const description =
    clean(metaContent(html, "og:description"), 500) ??
    clean(metaContent(html, "description"), 500) ??
    clean(metaContent(html, "twitter:description"), 500);

  const imageUrl =
    safeImageUrl(metaContent(html, "og:image"), finalUrl) ??
    safeImageUrl(metaContent(html, "twitter:image"), finalUrl);

  const iconHref =
    html.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]*href=["']([^"']+)["']/i)?.[1] ??
    html.match(/<link[^>]+href=["']([^"']+)["'][^>]*rel=["'][^"']*icon[^"']*["']/i)?.[1];
  const faviconUrl = safeImageUrl(iconHref, finalUrl) ?? safeImageUrl("/favicon.ico", finalUrl);

  return {
    title,
    description,
    imageUrl,
    faviconUrl,
    siteName: clean(metaContent(html, "og:site_name"), 80),
    finalUrl,
    statusCode: res.status,
  };
}
