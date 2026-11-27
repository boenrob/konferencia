import { requireConferenceManager } from "@/lib/permissions";
import { ConferenceForm } from "@/components/conference-form";
import { ConfirmButton } from "@/components/forms";
import { Alert } from "@/components/ui";
import { deleteConferenceAction, updateConferenceAction } from "../../actions";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ uj?: string }> }) {
  const { id } = await params;
  const { uj } = await searchParams;
  const { conference, user } = await requireConferenceManager(id);
  return (
    <div className="max-w-3xl space-y-6">
      {uj && <Alert tone="success">Konferencia létrehozva. Most add hozzá az előadókat és a programot, majd állítsd „Közzétéve” állapotra.</Alert>}
      <ConferenceForm action={updateConferenceAction} c={conference} />
      {user.role === "ADMIN" && (
        <div className="card border-red-200 p-6">
          <h2 className="font-semibold text-red-700">Veszélyzóna</h2>
          <p className="mt-1 text-sm text-slate-600">A konferencia törlése végleges: törlődik a program, a jelentkezések, az üzenetek és a fórum is. Megőrzéshez inkább archiváld.</p>
          <div className="mt-4"><ConfirmButton action={deleteConferenceAction} hidden={{ id: conference.id }} confirm="Biztosan véglegesen törlöd a konferenciát és minden adatát?" className="btn-danger btn-sm">Konferencia törlése</ConfirmButton></div>
        </div>
      )}
    </div>
  );
}
