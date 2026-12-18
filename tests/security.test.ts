import { describe, expect, it } from "vitest";
import { normalizeUrl, isPrivateHost, assertPublicUrl, safeImageUrl } from "@/lib/url-safety";

// These tests protect the SSRF guard: the server fetches user-supplied URLs, so
// it must never be able to reach its own private network or cloud metadata.
describe("normalizeUrl", () => {
  it("adds https:// when the scheme is missing", () => {
    expect(normalizeUrl("example.com/page")).toBe("https://example.com/page");
  });

  it("keeps http and https", () => {
    expect(normalizeUrl("http://example.com")).toBe("http://example.com/");
  });

  it("rejects other protocols", () => {
    expect(() => normalizeUrl("javascript:alert(1)")).toThrow();
    expect(() => normalizeUrl("file:///etc/passwd")).toThrow();
    expect(() => normalizeUrl("data:text/html,<h1>x</h1>")).toThrow();
  });

  it("rejects hostnames without a dot", () => {
    expect(() => normalizeUrl("http://intranet")).toThrow();
  });

  it("rejects empty input", () => {
    expect(() => normalizeUrl("   ")).toThrow();
  });
});

describe("isPrivateHost", () => {
  const blocked = [
    "localhost",
    "127.0.0.1",
    "10.0.0.5",
    "172.16.4.2",
    "172.31.255.255",
    "192.168.1.10",
    "169.254.169.254", // cloud metadata
    "100.64.1.1", // CGNAT
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "metadata.google.internal",
    "printer.local",
    "api.internal",
  ];

  it.each(blocked)("blocks %s", (host) => {
    expect(isPrivateHost(host)).toBe(true);
  });

  const allowed = ["example.com", "8.8.8.8", "172.32.0.1", "192.169.0.1", "sub.domain.co.uk"];
  it.each(allowed)("allows %s", (host) => {
    expect(isPrivateHost(host)).toBe(false);
  });
});

describe("assertPublicUrl", () => {
  it("returns a URL object for a normal destination", () => {
    expect(assertPublicUrl("https://example.com/path").hostname).toBe("example.com");
  });

  it("throws for private destinations", () => {
    expect(() => assertPublicUrl("http://169.254.169.254/latest/meta-data")).toThrow(/private network/);
    expect(() => assertPublicUrl("http://localhost:5432")).toThrow(/private network/);
  });
});

describe("safeImageUrl", () => {
  it("resolves relative image paths against the page URL", () => {
    expect(safeImageUrl("/img/cover.png", "https://example.com/post")).toBe("https://example.com/img/cover.png");
  });

  it("rejects private or non-http image URLs", () => {
    expect(safeImageUrl("http://127.0.0.1/logo.png")).toBeNull();
    expect(safeImageUrl("javascript:alert(1)")).toBeNull();
    expect(safeImageUrl(null)).toBeNull();
  });
});
