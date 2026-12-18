import { prisma } from "@/lib/prisma";
import { handler, ok, fail, enforceRateLimit } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { verifyPassword } from "@/lib/password";
import { createSessionCookie } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

// POST /api/auth/login
export const POST = handler(async (req: Request) => {
  // 10 attempts per 10 minutes per IP: stops password guessing.
  enforceRateLimit(req, "login", 10, 10 * 60 * 1000);

  const body = loginSchema.parse(await req.json());

  const user = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });
  // Same message for "no such user" and "wrong password" so the API does not
  // reveal which emails are registered.
  if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
    return fail("Email or password is incorrect", 401);
  }
  if (!user.isActive) return fail("This account has been deactivated. Contact an admin.", 403);

  await createSessionCookie({ sub: user.id, email: user.email, role: user.role, name: user.name });
  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "user.logged_in",
    entityType: "user",
    entityId: user.id,
  });

  return ok({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
