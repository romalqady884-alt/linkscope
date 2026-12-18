import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/constants";
import { Icon } from "@/components/icons";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0b1020] p-10 text-white lg:flex">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, #6366f1, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #8b5cf6, transparent 70%)" }}
        />
        <Link href="/" className="relative flex items-center gap-2.5 text-lg font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand">
            <Icon name="link" size={18} />
          </span>
          {APP_NAME}
        </Link>

        <div className="relative max-w-md">
          <h1 className="text-3xl font-semibold leading-tight">
            Short links that tell you what happens after the click.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            One dashboard for your links: previews, QR codes, click analytics and automatic broken-link checks.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/80">
            {[
              "Turn any URL into a short, readable link",
              "See clicks by day, device and source",
              "Get warned when a destination stops working",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-white/10">
                  <Icon name="check" size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/40">LinkScope · full-stack team challenge</p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white">
              <Icon name="link" size={18} />
            </span>
            <span className="text-lg font-semibold">{APP_NAME}</span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
