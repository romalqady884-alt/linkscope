import { prisma } from "@/lib/prisma";
import { handler, ok, fail, requireAdmin, ApiError } from "@/lib/api";
import { adminUserUpdateSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

type Context = { params: Promise<{ id: string }> };

// PATCH /api/admin/users/:id — promote/demote or activate/deactivate an account.
export const PATCH = handler(async (req: Request, ctx: Context) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;

  if (id === admin.id) return fail("You cannot change your own role or status", 400);

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) throw new ApiError("User not found", 404);

  const body = adminUserUpdateSchema.parse(await req.json());
  if (body.role === undefined && body.isActive === undefined) return fail("Nothing to update", 400);

  const user = await prisma.user.update({
    where: { id },
    data: { role: body.role ?? target.role, isActive: body.isActive ?? target.isActive },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  await logActivity({
    userId: admin.id,
    actorEmail: admin.email,
    action: "admin.user_updated",
    entityType: "user",
    entityId: id,
    meta: { role: user.role, isActive: user.isActive },
  });

  return ok({ user });
});
