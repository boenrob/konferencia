import Link from "next/link";
import { Lock, MessageSquare, Pin, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireConferenceMember } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";
import { topicStatusLabel } from "@/lib/labels";
import { Badge, EmptyState } from "@/components/ui";
import { ForumConferenceLabel } from "@/components/forum-label";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { conference, user, manager } = await requireConferenceMember(slug);
  const topics = await db.forumTopic.findMany({
    where: { conferenceId: conference.id, ...(manager ? {} : { OR: [{ status: "APPROVED" }, { authorId: user.id }] }) },
    include: { author: { select: { name: true } }, _count: { select: { posts: true, attachments: true } } },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
  });
  const pending = topics.filter((t) => t.status === "PENDING");
  const visible = manager ? topics.filter((t) => t.status !== "PENDING") : topics;
  return (
    <div className="max-w-4xl">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <ForumConferenceLabel title={conference.title} />
          <h2 className="mt-2 text-2xl font-bold">Fórum</h2>
          <p className="text-sm text-slate-600">A(z) <b>{conference.title}</b> résztvevőinek zárt fóruma. Az új témákat a szervezők hagyják jóvá.</p>
        </div>
        <Link href={`/konferenciak/${slug}/forum/uj`} className="btn-primary"><Plus className="h-4 w-4" />Új téma</Link>
      </div>
      {manager && pending.length > 0 && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="mb-2 font-semibold text-amber-900">Jóváhagyásra vár ({pending.length})</p>
          <ul className="space-y-1">
            {pending.map((t) => (
              <li key={t.id}><Link href={`/konferenciak/${slug}/forum/${t.id}`} className="link">{t.title}</Link> <span className="text-sm text-amber-800">– {t.author.name}</span></li>
            ))}
          </ul>
        </div>
      )}
      {visible.length === 0 ? (
        <EmptyState title="Még nincs téma" text="Indíts egy beszélgetést!" />
      ) : (
        <ul className="card divide-y divide-slate-100">
          {visible.map((t) => (
            <li key={t.id}>
              <Link href={`/konferenciak/${slug}/forum/${t.id}`} className="flex items-start gap-4 p-4 hover:bg-slate-50">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><MessageSquare className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {t.pinned && <Pin className="h-4 w-4 text-accent-500" />}
                    {t.locked && <Lock className="h-4 w-4 text-slate-400" />}
                    <p className="font-semibold">{t.title}</p>
                    {t.status !== "APPROVED" && <Badge color={t.status === "PENDING" ? "yellow" : "red"}>{topicStatusLabel[t.status]}</Badge>}
                  </div>
                  <p className="text-sm text-slate-500">{t.author.name} · {formatDateTime(t.createdAt)}</p>
                </div>
                <div className="text-right text-sm text-slate-500">
                  <p>{t._count.posts} válasz</p>
                  <p className="text-xs">frissítve {formatDateTime(t.updatedAt)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
