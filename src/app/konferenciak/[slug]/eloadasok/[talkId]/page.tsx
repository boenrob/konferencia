import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, MapPin } from "lucide-react";
import { db } from "@/lib/db";
import { formatDayHeading, formatTime } from "@/lib/format";
import { talkTypeLabel } from "@/lib/labels";
import { loadConference } from "@/services/conference";
import { canEditTalkMaterials } from "@/services/materials";
import { MaterialList } from "@/components/materials";
import { MaterialForm } from "@/components/material-form";
import { Avatar, Badge, CardSection } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ slug: string; talkId: string }> }) {
  const { slug, talkId } = await params;
  const { conference, user, member } = await loadConference(slug);
  const talk = await db.talk.findFirst({
    where: { id: talkId, conferenceId: conference.id },
    include: { speakers: { include: { speaker: true } }, materials: { orderBy: { createdAt: "asc" } } },
  });
  if (!talk) notFound();
  const canEdit = await canEditTalkMaterials(user, talk.id);
  return (
    <div className="max-w-4xl space-y-8">
      <Link href={`/konferenciak/${slug}/program`} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4" />Vissza a programhoz</Link>
      <div>
        <Badge color="blue">{talkTypeLabel[talk.type]}</Badge>
        <h2 className="mt-2 text-2xl font-bold sm:text-3xl">{talk.title}</h2>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
          <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />{formatDayHeading(talk.startsAt)}, {formatTime(talk.startsAt)}–{formatTime(talk.endsAt)}</span>
          {talk.room && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{talk.room}{talk.track ? ` · ${talk.track}` : ""}</span>}
        </div>
      </div>
      {talk.description && <div className="prose-text">{talk.description}</div>}
      {talk.speakers.length > 0 && (
        <div>
          <h3 className="mb-3 font-semibold">Előadó{talk.speakers.length > 1 ? "k" : ""}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {talk.speakers.map(({ speaker: s }) => (
              <Link key={s.id} href={`/konferenciak/${slug}/eloadok#eloado-${s.id}`} className="card flex items-center gap-3 p-4 hover:shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {s.photoUrl ? <img src={s.photoUrl} alt="" className="h-12 w-12 rounded-full object-cover" /> : <Avatar name={s.name} size={48} />}
                <div><p className="font-medium">{s.name}</p><p className="text-sm text-slate-500">{[s.title, s.organization].filter(Boolean).join(", ")}</p></div>
              </Link>
            ))}
          </div>
        </div>
      )}
      <div>
        <h3 className="mb-3 font-semibold">Előadás anyagai</h3>
        <MaterialList materials={talk.materials} canView={member || canEdit} canEdit={canEdit} />
      </div>
      {canEdit && (
        <CardSection title="Anyag feltöltése" description="Prezentáció, videó, szöveg vagy link – akár az előadás után is.">
          <MaterialForm talkId={talk.id} />
        </CardSection>
      )}
    </div>
  );
}
