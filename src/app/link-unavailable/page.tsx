import Link from "next/link";
import { APP_NAME } from "@/lib/constants";
import { Icon } from "@/components/icons";

export const metadata = { title: "Link unavailable · LinkScope" };

export default function LinkUnavailablePage() {
  return (
    <div className="grid min-h-screen place-items-center px-5">
      <div className="max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brandsoft text-brand">
          <Icon name="alert" size={24} />
        </span>
        <h1 className="mt-4 text-2xl font-semibold">This short link is not available</h1>
        <p className="mt-2 text-sm text-muted">
          The link may have been deleted, or its owner turned it off. Double-check the address you were given.
        </p>
        <Link href="/" className="btn-primary mt-6">
          Go to {APP_NAME}
        </Link>
      </div>
    </div>
  );
}
