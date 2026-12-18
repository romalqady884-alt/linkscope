import type { LinkStatus } from "@prisma/client";
import { safeFetch } from "./metadata";
import { assertPublicUrl } from "./url-safety";

export type HealthResult = {
  ok: boolean;
  statusCode: number | null;
  responseTimeMs: number;
  status: LinkStatus;
  error: string | null;
};

/** Map an HTTP status code to the status shown in the UI. */
export function classifyStatus(statusCode: number | null): LinkStatus {
  if (statusCode === null) return "BROKEN"; // no response at all
  if (statusCode >= 200 && statusCode < 300) return "HEALTHY";
  if (statusCode >= 300 && statusCode < 400) return "REDIRECT";
  return "BROKEN"; // 4xx and 5xx
}

/**
 * Check one URL. We try HEAD first (cheap, no body), and fall back to GET when
 * the server does not implement HEAD (405/501) or refuses it.
 */
export async function checkLinkHealth(rawUrl: string): Promise<HealthResult> {
  const started = Date.now();
  try {
    assertPublicUrl(rawUrl);
  } catch (error) {
    return {
      ok: false,
      statusCode: null,
      responseTimeMs: 0,
      status: "BROKEN",
      error: error instanceof Error ? error.message : "Invalid URL",
    };
  }

  const attempt = async (method: "HEAD" | "GET") => safeFetch(rawUrl, { method });

  try {
    let res = await attempt("HEAD");
    if (res.status === 405 || res.status === 501 || res.status === 403) {
      res = await attempt("GET");
    }
    const responseTimeMs = Date.now() - started;
    const status = classifyStatus(res.status);
    return {
      ok: status !== "BROKEN",
      statusCode: res.status,
      responseTimeMs,
      status,
      error: null,
    };
  } catch (error) {
    const responseTimeMs = Date.now() - started;
    const message =
      error instanceof Error
        ? error.name === "AbortError"
          ? "Request timed out after 7 seconds"
          : error.message
        : "Unknown network error";
    return { ok: false, statusCode: null, responseTimeMs, status: "BROKEN", error: message };
  }
}
