import { prisma } from "@/lib/prisma";
import { handler, ok, fail, enforceRateLimit } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { hashPassword, passwordProblem } from "@/lib/password";
import { createSessionCookie } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

// POST /api/auth/register — create an account and sign the user in.
export const POST = handler(async (req: Request) => {
  enforceRateLimit(req, "register", 5, 10 * 60 * 1000); // 5 accounts per 10 minutes per IP

  const body = registerSchema.parse(await req.json());

  const problem = passwordProblem(body.password);
  if (problem) return fail(problem, 422);

  const existing = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });
  if (existing) return fail("An account with this email already exists", 409);

  const user = await prisma.user.create({
    data: {
      name: body.name,
      email: body.email.toLowerCase(),
      passwordHash: await hashPassword(body.password),
      role: "USER",
    },
    select: { id: true, name: true, email: true, role: true },
  });

  await createSessionCookie({ sub: user.id, email: user.email, role: user.role, name: user.name });
  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "user.registered",
    entityType: "user",
    entityId: user.id,
  });

  return ok({ user }, 201);
});
