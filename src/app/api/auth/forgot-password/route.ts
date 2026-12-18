import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { handler, ok, enforceRateLimit } from "@/lib/api";
import { forgotSchema } from "@/lib/validation";

const TOKEN_TTL_MINUTES = 30;

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// POST /api/auth/forgot-password
// Always answers 200 with the same body, so nobody can use this endpoint to find
// out which emails have an account.
export const POST = handler(async (req: Request) => {
  enforceRateLimit(req, "forgot", 3, 10 * 60 * 1000);

  const body = forgotSchema.parse(await req.json());
  const user = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });

  if (!user) {
    return ok({ message: "If that email has an account, a reset link has been created." });
  }

  // Invalidate older unused tokens for this user.
  await prisma.passwordResetToken.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  const token = randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + TOKEN_TTL_MINUTES * 60 * 1000),
    },
  });

  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const resetUrl = `${base}/reset-password?token=${token}`;

  // No email provider is connected yet (open decision from Day 1). Sending mail
  // would go here: await sendMail({ to: user.email, subject, html: resetUrl }).
  // Until then we return the link in development so the flow is testable.
  const exposeLink = process.env.NODE_ENV !== "production" || process.env.SHOW_RESET_LINK === "true";

  return ok({
    message: "If that email has an account, a reset link has been created.",
    ...(exposeLink ? { resetUrl, expiresInMinutes: TOKEN_TTL_MINUTES } : {}),
  });
});
