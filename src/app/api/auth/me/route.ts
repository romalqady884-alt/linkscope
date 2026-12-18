import { handler, ok, requireUser } from "@/lib/api";

// GET /api/auth/me — the signed-in user, or 401.
export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  return ok({ user });
});
