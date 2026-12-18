import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePageAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { AdminUserActions } from "@/components/admin-user-actions";

export const metadata = { title: "Users · LinkScope admin" };
export const dynamic = "force-dynamic";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requirePageAdmin();
  const { q } = await searchParams;

  const users = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : {},
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { _count: { select: { links: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="mt-1 text-sm text-muted">{users.length} accounts shown. Promote, demote or deactivate.</p>
        </div>
        <form className="flex gap-2">
          <input name="q" defaultValue={q ?? ""} placeholder="Search name or email" className="input w-56 py-2 text-xs" />
          <button type="submit" className="btn-ghost btn-sm">
            Search
          </button>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b bg-panel2">
              <tr>
                <th className="th">User</th>
                <th className="th">Role</th>
                <th className="th">Status</th>
                <th className="th">Links</th>
                <th className="th">Joined</th>
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b last:border-0">
                  <td className="td">
                    <p className="font-medium">{user.name}</p>
                    <p className="text-xs text-muted">{user.email}</p>
                  </td>
                  <td className="td">
                    <span className={`badge ${user.role === "ADMIN" ? "bg-brandsoft text-brand" : "bg-panel2 text-muted"}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="td">
                    <span className={`badge ${user.isActive ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"}`}>
                      {user.isActive ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="td">{user._count.links}</td>
                  <td className="td text-xs text-muted">{formatDate(user.createdAt)}</td>
                  <td className="td">
                    <AdminUserActions user={{ id: user.id, role: user.role, isActive: user.isActive }} isSelf={user.id === me?.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted">
        Looking for a link? <Link href="/admin/links" className="text-brand hover:underline">Browse all links</Link>
      </p>
    </div>
  );
}
