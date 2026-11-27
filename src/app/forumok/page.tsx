import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDateRange, formatDateTime } from "@/lib/format";
import { ForumConferenceLabel } from "@/components/forum-label";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Fórumok" };

/** Az összes konferencia fóruma, amelyhez hozzáférsz – konferenciánként csoportosítva. */
export default async function Page() {
  const user = await requireUser("/forumok");
  const conferences = await db.conference.findMany({
    where: user.role === "ADMIN" ? {} : { OR: [{ registrations: { some: { userId: user.id, status: "REGISTERED" } } }, { organizers: { some: { userId: user.id } } }] },
    orderBy: { startDate: "desc" },
    include: {
      organizers: { where: { userId: user.id }, select: { userId: true } },
      topics: {
        orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
        take: 5,
        include: { author: { select: { name: true } }, _count: { select: { posts: true } } },
      },
    },
  });
  return (
    <div className="container-page py-12">
      <PageHeader title="Fórumok" subtitle="Azoknak a konferenciáknak a zárt fórumai, amelyekre jelentkeztél." />
      {conferences.length === 0 ? (
        <EmptyState title="Még nincs elérhető fórum" text="Jelentkezz egy konferenciára, és eléred a résztvevők fórumát." action={<Link href="/konferenciak" className="btn-primary">Konferenciák</Link>} />
      ) : (
        <div className="space-y-6">
          {conferences.map((c) => {
            const manager = user.role === "ADMIN" || c.organizers.length > 0;
            const topics = c.topics.filter((t) => t.status === "APPROVED" || manager || t.authorId === user.id);
            return (
              <section key={c.id} className="card overflow-hidden">
                <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <ForumConferenceLabel title={c.title} />
                    <p className="mt-1 text-sm text-slate-500">{formatDateRange(c.startDate, c.endDate)}{c.location ? ` · ${c.location}` : ""}</p>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/konferenciak/${c.slug}/forum/uj`} className="btn-secondary btn-sm">Új téma</Link>
                    <Link href={`/konferenciak/${c.slug}/forum`} className="btn-primary btn-sm">Fórum megnyitása</Link>
                  </div>
                </div>
                {topics.length === 0 ? (
                  <p className="p-5 text-sm text-slate-500">Még nincs téma ebben a fórumban.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {topics.map((t) => (
                      <li key={t.id}>
                        <Link href={`/konferenciak/${c.slug}/forum/${t.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                          <MessageSquare className="h-4 w-4 shrink-0 text-brand-600" />
                          <span className="min-w-0 flex-1 truncate font-medium">{t.title}</span>
                          {t.status === "PENDING" && <span className="badge bg-amber-100 text-amber-800">Jóváhagyásra vár</span>}
                          <span className="hidden text-xs text-slate-500 sm:inline">{t.author.name} · {t._count.posts} válasz · {formatDateTime(t.updatedAt)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
