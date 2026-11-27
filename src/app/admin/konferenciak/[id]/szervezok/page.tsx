import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ActionForm, ConfirmButton, Field, SubmitButton } from "@/components/forms";
import { Avatar, CardSection } from "@/components/ui";
import { avatarUrl } from "@/lib/avatar";
import { addOrganizerAction, removeOrganizerAction } from "../../../actions";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin();
  const orgs = await db.conferenceOrganizer.findMany({ where: { conferenceId: id }, include: { user: true } });
  return (
    <div className="max-w-2xl space-y-6">
      <CardSection title="Szervező hozzáadása" description="A szervezők kezelhetik a konferencia adatait, programját, résztvevőit és moderálhatják a fórumot.">
        <ActionForm action={addOrganizerAction} resetOnSuccess className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <input type="hidden" name="conferenceId" value={id} />
          <Field name="email" label="Regisztrált felhasználó e-mail címe" type="email" required className="flex-1" />
          <SubmitButton>Hozzáadás</SubmitButton>
        </ActionForm>
      </CardSection>
      <ul className="card divide-y divide-slate-100">
        {orgs.length === 0 && <li className="p-4 text-sm text-slate-500">Nincs kijelölt szervező (az adminok mindent kezelhetnek).</li>}
        {orgs.map((o) => (
          <li key={o.userId} className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3"><Avatar name={o.user.name} src={avatarUrl(o.user)} /><div><p className="font-medium">{o.user.name}</p><p className="text-sm text-slate-500">{o.user.email}</p></div></div>
            <ConfirmButton action={removeOrganizerAction} hidden={{ conferenceId: id, userId: o.userId }} confirm="Eltávolítod a szervezőt?" className="btn-ghost btn-sm text-red-600">Eltávolítás</ConfirmButton>
          </li>
        ))}
      </ul>
    </div>
  );
}
