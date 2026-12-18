import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { detectDevice, hashIp, isBot, referrerHost } from "@/lib/device";
import { clientIp } from "@/lib/api";

// GET /s/:slug — the public short link.
// This route must stay fast: it writes one click row, bumps a counter and
// redirects. No HTML is rendered here.
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;

  const link = await prisma.link.findUnique({
    where: { slug },
    select: { id: true, url: true, isActive: true },
  });

  if (!link || !link.isActive) {
    return NextResponse.redirect(new URL("/link-unavailable", req.url));
  }

  const userAgent = req.headers.get("user-agent");
  const referrer = req.headers.get("referer");
  const bot = isBot(userAgent);

  try {
    await prisma.$transaction([
      prisma.click.create({
        data: {
          linkId: link.id,
          referrer: referrerHost(referrer),
          userAgent: userAgent?.slice(0, 300) ?? null,
          device: detectDevice(userAgent),
          ipHash: hashIp(clientIp(req)),
          isBot: bot,
        },
      }),
      // Bots do not inflate the public counter, but the raw event is kept.
      ...(bot ? [] : [prisma.link.update({ where: { id: link.id }, data: { clickCount: { increment: 1 } } })]),
    ]);
  } catch (error) {
    // A failed analytics write must never stop the redirect.
    console.error("[redirect] click not recorded:", error);
  }

  return NextResponse.redirect(link.url, 307);
}
