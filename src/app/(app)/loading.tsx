export default function Loading() {
  return (
    <div className="space-y-4 p-2">
      <div className="skeleton h-8 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-28" />
        ))}
      </div>
      <div className="skeleton h-64 w-full" />
    </div>
  );
}
