import type { Speaker, Talk } from "@prisma/client";
import { toInputDateTime } from "@/lib/format";
import { talkTypeLabel } from "@/lib/labels";
import { saveTalkAction } from "@/app/admin/actions";
import { ActionForm, Field, Select, SubmitButton, TextArea } from "./forms";

export function TalkForm({ conferenceId, speakers, talk, selected = [], defaultStart }: { conferenceId: string; speakers: Speaker[]; talk?: Talk; selected?: string[]; defaultStart?: Date }) {
  return (
    <ActionForm action={saveTalkAction} resetOnSuccess={!talk}>
      <input type="hidden" name="conferenceId" value={conferenceId} />
      {talk && <input type="hidden" name="id" value={talk.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="title" label="Cím" required defaultValue={talk?.title} className="sm:col-span-2" />
        <Select name="type" label="Típus" defaultValue={talk?.type ?? "TALK"} options={Object.entries(talkTypeLabel).map(([value, label]) => ({ value, label }))} />
        <div className="grid grid-cols-2 gap-4">
          <Field name="room" label="Terem" defaultValue={talk?.room} />
          <Field name="track" label="Szekció" defaultValue={talk?.track} />
        </div>
        <Field name="startsAt" label="Kezdés" type="datetime-local" required defaultValue={toInputDateTime(talk?.startsAt ?? defaultStart)} />
        <Field name="endsAt" label="Befejezés" type="datetime-local" required defaultValue={toInputDateTime(talk?.endsAt ?? defaultStart)} />
        <TextArea name="description" label="Leírás" rows={3} defaultValue={talk?.description} className="sm:col-span-2" />
      </div>
      {speakers.length > 0 && (
        <fieldset>
          <legend className="label">Előadók</legend>
          <div className="flex flex-wrap gap-2">
            {speakers.map((s) => (
              <label key={s.id} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                <input type="checkbox" name="speakerIds" value={s.id} defaultChecked={selected.includes(s.id)} className="accent-brand-700" />
                {s.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <SubmitButton>{talk ? "Mentés" : "Programpont hozzáadása"}</SubmitButton>
    </ActionForm>
  );
}
