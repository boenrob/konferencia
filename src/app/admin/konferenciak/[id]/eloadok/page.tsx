import { db } from "@/lib/db";
import { requireConferenceManager } from "@/lib/permissions";
import { ConfirmButton } from "@/components/forms";
import { SpeakerForm } from "@/components/speaker-form";
import { Avatar, Badge, CardSection, EmptyState } from "@/components/ui";
import { deleteSpeakerAction } from "../../../actions";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireConferenceManager(id);
  const speakers = await db.speaker.findMany({ where: { conferenceId: id }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { user: { select: { email: true } }, _count: { select: { talks: true } } } });
  return (
    <div className="space-y-6">
      <CardSection title="Új előadó"><SpeakerForm conferenceId={id} /></CardSection>
      {speakers.length === 0 ? <EmptyState title="Még nincs előadó" /> : (
        <ul className="space-y-3">
          {speakers.map((s) => (
            <li key={s.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={s.name} />
                  <div>
                    <p className="font-semibold">{s.name} {s.user && <Badge color="green">Fiókhoz kapcsolva</Badge>}</p>
                    <p className="text-sm text-slate-600">{[s.title, s.organization].filter(Boolean).join(", ")} · {s._count.talks} előadás</p>
                  </div>
                </div>
                <ConfirmButton action={deleteSpeakerAction} hidden={{ conferenceId: id, id: s.id }} confirm="Törlöd az előadót?" className="btn-ghost btn-sm text-red-600">Törlés</ConfirmButton>
              </div>
              <details className="border-t border-slate-100">
                <summary className="cursor-pointer px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Szerkesztés</summary>
                <div className="p-4 pt-2"><SpeakerForm conferenceId={id} s={s} userEmail={s.user?.email} /></div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
