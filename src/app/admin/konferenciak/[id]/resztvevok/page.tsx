import { Download, FileSpreadsheet } from "lucide-react";
import { db } from "@/lib/db";
import { requireConferenceManager } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";
import { registrationStatusLabel } from "@/lib/labels";
import { ActionForm, Checkbox, ConfirmButton, Field, SubmitButton } from "@/components/forms";
import { Badge, CardSection, EmptyState } from "@/components/ui";
import { addParticipantAction, importParticipantsAction, resendInviteAction, setRegistrationStatusAction } from "../../../actions";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string; allapot?: string }> }) {
  const { id } = await params;
  const { q, allapot } = await searchParams;
  await requireConferenceManager(id);
  const status = allapot === "lemondott" ? "CANCELLED" : allapot === "mind" ? undefined : "REGISTERED";
  const regs = await db.registration.findMany({
    where: {
      conferenceId: id,
      ...(status ? { status } : {}),
      ...(q ? { user: { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { organization: { contains: q, mode: "insensitive" } }] } } : {}),
    },
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <CardSection title="Résztvevők importálása" description="CSV vagy Excel (.xlsx) fájl. Kötelező oszlop: Email. Ajánlott: Név, Telefon, WhatsApp, Viber, Szervezet, Beosztás.">
          <ActionForm action={importParticipantsAction} resetOnSuccess>
            <input type="hidden" name="conferenceId" value={id} />
            <input type="file" name="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-800" />
            <Checkbox name="sendInvites" defaultChecked label="Meghívó / visszaigazoló e-mail küldése" hint="Az új résztvevők linket kapnak a fiókjuk aktiválásához." />
            <div className="flex flex-wrap items-center gap-3">
              <SubmitButton pendingText="Importálás…">Importálás</SubmitButton>
              <a href="/api/admin/import-template" className="link inline-flex items-center gap-1 text-sm"><FileSpreadsheet className="h-4 w-4" />Mintafájl letöltése</a>
            </div>
          </ActionForm>
        </CardSection>
        <CardSection title="Résztvevő hozzáadása egyenként">
          <ActionForm action={addParticipantAction} resetOnSuccess>
            <input type="hidden" name="conferenceId" value={id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="email" label="E-mail cím" type="email" required />
              <Field name="name" label="Név" />
            </div>
            <Checkbox name="sendInvites" defaultChecked label="Meghívó / visszaigazoló e-mail küldése" />
            <SubmitButton>Hozzáadás</SubmitButton>
          </ActionForm>
        </CardSection>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form className="flex flex-wrap gap-2">
          <input name="q" defaultValue={q} placeholder="Név, e-mail, szervezet" className="input sm:w-64" />
          <select name="allapot" defaultValue={allapot ?? ""} className="input w-auto">
            <option value="">Aktív jelentkezők</option>
            <option value="lemondott">Lemondottak</option>
            <option value="mind">Mind</option>
          </select>
          <button className="btn-secondary">Szűrés</button>
        </form>
        <a href={`/api/admin/conferences/${id}/participants`} className="btn-secondary"><Download className="h-4 w-4" />Export (CSV)</a>
      </div>

      {regs.length === 0 ? <EmptyState title="Nincs találat" /> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>Név</th><th>Elérhetőség</th><th>Láthatóság</th><th>Állapot</th><th>Jelentkezett</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {regs.map((r) => {
                const vis = [r.showEmail && "e-mail", r.showPhone && "telefon", r.showWhatsapp && "WhatsApp", r.showViber && "Viber", r.showLinkedin && "LinkedIn", r.showFacebook && "Facebook"].filter(Boolean).join(", ");
                return (
                  <tr key={r.id}>
                    <td className="min-w-44">
                      <p className="font-medium">{r.user.name}</p>
                      <p className="text-xs text-slate-500">{[r.user.jobTitle, r.user.organization].filter(Boolean).join(", ")}</p>
                      {!r.user.passwordHash && <Badge color="yellow">Fiók nincs aktiválva</Badge>}
                    </td>
                    <td className="text-slate-600">
                      <p>{r.user.email}</p>
                      {r.user.phone && <p className="text-xs">Tel: {r.user.phone}</p>}
                      {r.user.whatsapp && <p className="text-xs">WhatsApp: {r.user.whatsapp}</p>}
                      {r.user.viber && <p className="text-xs">Viber: {r.user.viber}</p>}
                      {r.user.linkedinUrl && <a href={r.user.linkedinUrl} target="_blank" rel="noopener noreferrer" className="link block text-xs">LinkedIn</a>}
                      {r.user.facebookUrl && <a href={r.user.facebookUrl} target="_blank" rel="noopener noreferrer" className="link block text-xs">Facebook</a>}
                    </td>
                    <td className="min-w-36 text-xs text-slate-600">{r.showInDirectory ? "Listában látszik" : "Rejtett"}{vis && <><br />Megosztva: {vis}</>}</td>
                    <td><Badge color={r.status === "REGISTERED" ? "green" : "gray"}>{registrationStatusLabel[r.status]}</Badge>{r.source !== "web" && <p className="mt-1 text-xs text-slate-400">{r.source === "import" ? "importált" : "admin"}</p>}{r.note && <p className="mt-1 max-w-48 text-xs text-slate-500" title={r.note}>💬 {r.note}</p>}</td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(r.createdAt)}</td>
                    <td className="text-right"><div className="flex flex-col items-end gap-1">
                      {!r.user.passwordHash && <ConfirmButton action={resendInviteAction} hidden={{ conferenceId: id, userId: r.userId }} className="btn-ghost btn-sm">Meghívó újra</ConfirmButton>}
                      {r.status === "REGISTERED" ? (
                        <ConfirmButton action={setRegistrationStatusAction} hidden={{ conferenceId: id, registrationId: r.id, op: "cancel" }} confirm={`Lemondod ${r.user.name} jelentkezését?`} className="btn-ghost btn-sm text-red-600">Lemondás</ConfirmButton>
                      ) : (
                        <ConfirmButton action={setRegistrationStatusAction} hidden={{ conferenceId: id, registrationId: r.id, op: "restore" }} className="btn-ghost btn-sm">Visszaállítás</ConfirmButton>
                      )}
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
