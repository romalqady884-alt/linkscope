import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { handler, ok, requireUser, ApiError } from "@/lib/api";
import { shortUrl } from "@/lib/format";

type Context = { params: Promise<{ id: string }> };

// GET /api/links/:id/qr — returns the QR code as a PNG data URL (no extra
// dependency on an image service, works offline).
export const GET = handler(async (req: Request, ctx: Context) => {
  const user = await requireUser(req);
  const { id } = await ctx.params;

  const link = await prisma.link.findFirst({ where: { id, userId: user.id }, select: { slug: true, title: true } });
  if (!link) throw new ApiError("Link not found", 404);

  const target = shortUrl(link.slug);
  const dataUrl = await QRCode.toDataURL(target, {
    width: 512,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#0f172a", light: "#ffffff" },
  });

  return ok({ dataUrl, target, slug: link.slug, title: link.title });
});
