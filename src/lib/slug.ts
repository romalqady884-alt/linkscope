// Small helpers that turn a title into a short, readable, URL-safe code.

const RESERVED = new Set([
  "api", "admin", "dashboard", "login", "register", "logout", "s", "settings",
  "forgot-password", "reset-password", "new", "links", "collections", "analytics",
]);

export function slugify(input: string, maxLength = 40): string {
  const base = input
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "") // drop everything that is not a-z, 0-9, space or dash
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base.slice(0, maxLength) || "link";
}

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // no 0/o/1/l to avoid confusion

export function randomCode(length = 7): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

/** Build a code that is not taken yet. `taken` is a lookup function. */
export async function uniqueSlug(
  preferred: string | undefined,
  isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
  let candidate = slugify(preferred ?? "") || randomCode();
  if (RESERVED.has(candidate)) candidate = `${candidate}-link`;
  if (!(await isTaken(candidate))) return candidate;

  for (let attempt = 0; attempt < 6; attempt++) {
    const next = `${candidate}-${randomCode(4)}`;
    if (!(await isTaken(next))) return next;
  }
  // Practically unreachable, but never loop forever.
  return randomCode(10);
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(slug) && !RESERVED.has(slug);
}
