import { prisma } from "@/lib/prisma";
import { handler, ok, requireUser, ApiError } from "@/lib/api";

type Context = { params: Promise<{ id: string }> };

// DELETE /api/tags/:id — removes the tag from every link that uses it.
export const DELETE = handler(async (req: Request, ctx: Context) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;

  const tag = await prisma.tag.findFirst({ where: { id, userId: user.id } });
  if (!tag) throw new ApiError("Tag not found", 404);

  await prisma.tag.delete({ where: { id } });
  return ok({ success: true });
});
