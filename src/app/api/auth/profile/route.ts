import { prisma } from "@/lib/prisma";
import { handler, ok, fail, requireUser, enforceRateLimit } from "@/lib/api";
import { profileSchema } from "@/lib/validation";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/password";
import { logActivity } from "@/lib/activity";

// PATCH /api/auth/profile — change the display name and/or the password.
export const PATCH = handler(async (req: Request) => {
  const user = await requireUser(req);
  enforceRateLimit(req, "profile", 20, 60 * 1000);

  const body = profileSchema.parse(await req.json());
  const data: { name?: string; passwordHash?: string } = {};

  if (body.name && body.name !== user.name) data.name = body.name;

  if (body.newPassword) {
    if (!body.currentPassword) return fail("Enter your current password to set a new one", 422);
    const current = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    if (!(await verifyPassword(body.currentPassword, current.passwordHash))) {
      return fail("Your current password is incorrect", 403);
    }
    const problem = passwordProblem(body.newPassword);
    if (problem) return fail(problem, 422);
    data.passwordHash = await hashPassword(body.newPassword);
  }

  if (Object.keys(data).length === 0) return fail("Nothing to update", 400);

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: { id: true, name: true, email: true, role: true },
  });

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: data.passwordHash ? "user.password_changed" : "user.profile_updated",
    entityType: "user",
    entityId: user.id,
  });

  return ok({ user: updated });
});
