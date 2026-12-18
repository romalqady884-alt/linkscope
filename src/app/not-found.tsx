import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-5">
      <div className="max-w-md text-center">
        <p className="text-5xl font-semibold text-brand">404</p>
        <h1 className="mt-3 text-xl font-semibold">We could not find that page</h1>
        <p className="mt-2 text-sm text-muted">The link may be wrong, or the item was deleted.</p>
        <Link href="/dashboard" className="btn-primary mt-5">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
