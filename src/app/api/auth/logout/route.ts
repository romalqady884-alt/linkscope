import { handler, ok } from "@/lib/api";
import { destroySessionCookie } from "@/lib/auth";

// POST /api/auth/logout — clears the session cookie.
export const POST = handler(async () => {
  await destroySessionCookie();
  return ok({ success: true });
});
