import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { handler, ok, fail, enforceRateLimit } from "@/lib/api";
import { resetSchema } from "@/lib/validation";
import { hashPassword, passwordProblem } from "@/lib/password";
import { logActivity } from "@/lib/activity";

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// POST /api/auth/reset-password — finish the forgot-password flow.
export const POST = handler(async (req: Request) => {
  enforceRateLimit(req, "reset", 5, 10 * 60 * 1000);

  const body = resetSchema.parse(await req.json());
  const problem = passwordProblem(body.password);
  if (problem) return fail(problem, 422);

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: sha256(body.token) },
    include: { user: true },
  });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return fail("This reset link is invalid or has expired. Request a new one.", 400);
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: await hashPassword(body.password) },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  await logActivity({
    userId: record.userId,
    actorEmail: record.user.email,
    action: "user.password_reset",
    entityType: "user",
    entityId: record.userId,
  });

  return ok({ message: "Password updated. You can sign in now." });
});
