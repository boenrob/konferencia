import Link from "next/link";
import { db } from "@/lib/db";
import { requireConferenceManager } from "@/lib/permissions";
import { formatDayHeading, formatTime } from "@/lib/format";
import { talkTypeLabel } from "@/lib/labels";
import { ConfirmButton } from "@/components/forms";
import { TalkForm } from "@/components/talk-form";
import { MaterialForm } from "@/components/material-form";
import { Badge, CardSection, EmptyState } from "@/components/ui";
import { deleteTalkAction } from "../../../actions";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { conference } = await requireConferenceManager(id);
  const [talks, speakers] = await Promise.all([
    db.talk.findMany({ where: { conferenceId: id }, orderBy: { startsAt: "asc" }, include: { speakers: { include: { speaker: true } }, _count: { select: { materials: true } } } }),
    db.speaker.findMany({ where: { conferenceId: id }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  const last = talks.at(-1);
  return (
    <div className="space-y-6">
      <CardSection title="Új programpont" description={speakers.length === 0 ? "Tipp: előbb vedd fel az előadókat az Előadók fülön, így itt hozzárendelheted őket." : undefined}>
        <TalkForm conferenceId={id} speakers={speakers} defaultStart={last?.endsAt ?? conference.startDate} />
      </CardSection>
      {talks.length === 0 ? (
        <EmptyState title="Még nincs programpont" />
      ) : (
        <ul className="space-y-3">
          {talks.map((t) => (
            <li key={t.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{formatDayHeading(t.startsAt)} · {formatTime(t.startsAt)}–{formatTime(t.endsAt)}{t.room ? ` · ${t.room}` : ""}</p>
                  <p className="mt-0.5 font-semibold">{t.title} {t.type !== "TALK" && <Badge color="blue">{talkTypeLabel[t.type]}</Badge>}</p>
                  {t.speakers.length > 0 && <p className="text-sm text-slate-600">{t.speakers.map((s) => s.speaker.name).join(", ")}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/konferenciak/${conference.slug}/eloadasok/${t.id}`} className="btn-ghost btn-sm">Anyagok ({t._count.materials})</Link>
                  <ConfirmButton action={deleteTalkAction} hidden={{ conferenceId: id, id: t.id }} confirm="Törlöd a programpontot és az anyagait?" className="btn-ghost btn-sm text-red-600">Törlés</ConfirmButton>
                </div>
              </div>
              <details className="border-t border-slate-100">
                <summary className="cursor-pointer px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Szerkesztés</summary>
                <div className="p-4 pt-2"><TalkForm conferenceId={id} speakers={speakers} talk={t} selected={t.speakers.map((s) => s.speakerId)} /></div>
              </details>
              {t.type !== "BREAK" && (
                <details className="border-t border-slate-100">
                  <summary className="cursor-pointer px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Anyag feltöltése</summary>
                  <div className="p-4 pt-2"><MaterialForm talkId={t.id} /></div>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
