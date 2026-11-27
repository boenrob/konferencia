import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDateRange } from "@/lib/format";
import { conferenceStatusLabel } from "@/lib/labels";
import { managedConferences, managedConferenceWhere } from "@/services/admin";
import { Badge, EmptyState, PageHeader } from "@/components/ui";

export default async function Page() {
  const user = await requireUser();
  const list = await managedConferences(user);
  const where = managedConferenceWhere(user);
  const [participants, pendingTopics] = await Promise.all([
    db.registration.count({ where: { status: "REGISTERED", conference: where } }),
    db.forumTopic.findMany({ where: { status: "PENDING", conference: where }, include: { conference: true, author: true }, take: 10 }),
  ]);
  const upcoming = list.filter((c) => c.endDate >= new Date()).length;
  const stats = [
    { label: "Konferencia", value: list.length },
    { label: "Közelgő", value: upcoming },
    { label: "Aktív jelentkezés", value: participants },
    { label: "Jóváhagyásra váró téma", value: pendingTopics.length },
  ];
  return (
    <div className="space-y-8">
      <PageHeader title="Áttekintés" actions={user.role === "ADMIN" && <Link href="/admin/konferenciak/uj" className="btn-primary"><Plus className="h-4 w-4" />Új konferencia</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5"><p className="text-sm text-slate-500">{s.label}</p><p className="mt-1 text-3xl font-bold text-brand-900">{s.value}</p></div>
        ))}
      </div>
      {pendingTopics.length > 0 && (
        <div className="card p-5">
          <h2 className="mb-3 font-semibold">Jóváhagyásra váró fórumtémák</h2>
          <ul className="space-y-2 text-sm">
            {pendingTopics.map((t) => (
              <li key={t.id}><Link href={`/konferenciak/${t.conference.slug}/forum/${t.id}`} className="link">{t.title}</Link> <span className="text-slate-500">– {t.author.name}, {t.conference.title}</span></li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h2 className="mb-3 text-lg font-semibold">Konferenciák</h2>
        {list.length === 0 ? <EmptyState title="Nincs konferencia" /> : (
          <div className="card overflow-x-auto">
            <table className="table">
              <thead><tr><th>Cím</th><th>Időpont</th><th>Állapot</th><th className="text-right">Résztvevő</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td><Link href={`/admin/konferenciak/${c.id}`} className="font-medium hover:text-brand-800">{c.title}</Link></td>
                    <td className="whitespace-nowrap text-slate-600">{formatDateRange(c.startDate, c.endDate)}</td>
                    <td><Badge color={c.status === "PUBLISHED" ? "green" : c.status === "DRAFT" ? "yellow" : "gray"}>{conferenceStatusLabel[c.status]}</Badge></td>
                    <td className="text-right">{c._count.registrations}{c.capacity ? ` / ${c.capacity}` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
