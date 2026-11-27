import type { Speaker } from "@prisma/client";
import { saveSpeakerAction } from "@/app/admin/actions";
import { ActionForm, Field, SubmitButton, TextArea } from "./forms";

export function SpeakerForm({ conferenceId, s, userEmail }: { conferenceId: string; s?: Speaker; userEmail?: string | null }) {
  return (
    <ActionForm action={saveSpeakerAction} resetOnSuccess={!s}>
      <input type="hidden" name="conferenceId" value={conferenceId} />
      {s && <input type="hidden" name="id" value={s.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label="Név" required defaultValue={s?.name} />
        <Field name="title" label="Beosztás / titulus" defaultValue={s?.title} />
        <Field name="organization" label="Szervezet" defaultValue={s?.organization} />
        <Field name="photoUrl" label="Fotó URL" type="url" defaultValue={s?.photoUrl} placeholder="https://" />
        <TextArea name="bio" label="Bemutatkozás" rows={3} defaultValue={s?.bio} className="sm:col-span-2" />
        <Field name="userEmail" label="Kapcsolt fiók e-mail címe" type="email" defaultValue={userEmail} hint="Ha megadod, az előadó maga is feltöltheti az előadása anyagait." />
        <Field name="sortOrder" label="Sorrend" type="number" defaultValue={s?.sortOrder ?? 0} />
      </div>
      <SubmitButton>{s ? "Mentés" : "Előadó hozzáadása"}</SubmitButton>
    </ActionForm>
  );
}
