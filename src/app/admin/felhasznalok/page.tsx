import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { ConfirmButton } from "@/components/forms";
import { Badge, PageHeader } from "@/components/ui";
import { setUserRoleAction } from "../actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const admin = await requireAdmin();
  const { q } = await searchParams;
  const users = await db.user.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {},
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { _count: { select: { registrations: { where: { status: "REGISTERED" } } } } },
  });
  return (
    <div>
      <PageHeader title="Felhasználók" actions={<form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Név vagy e-mail" className="input w-56" /><button className="btn-secondary">Keresés</button></form>} />
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Név</th><th>E-mail</th><th>Jelentkezések</th><th>Regisztrált</th><th>Szerep</th><th /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="font-medium">{u.name}{!u.passwordHash && <span className="ml-2"><Badge color="yellow">Nem aktivált</Badge></span>}</td>
                <td className="text-slate-600">{u.email}</td>
                <td>{u._count.registrations}</td>
                <td className="whitespace-nowrap text-slate-500">{formatDate(u.createdAt)}</td>
                <td>{u.role === "ADMIN" ? <Badge color="blue">Admin</Badge> : <Badge>Felhasználó</Badge>}</td>
                <td className="text-right">
                  {u.id !== admin.id && (
                    <ConfirmButton action={setUserRoleAction} hidden={{ userId: u.id, role: u.role === "ADMIN" ? "USER" : "ADMIN" }} confirm={u.role === "ADMIN" ? "Elveszed az admin jogot?" : `Admin jogot adsz ${u.name} számára?`} className="btn-ghost btn-sm">
                      {u.role === "ADMIN" ? "Admin jog elvétele" : "Admin jog adása"}
                    </ConfirmButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
