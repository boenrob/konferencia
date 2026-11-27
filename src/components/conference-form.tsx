import type { Conference } from "@prisma/client";
import { toInputDate } from "@/lib/format";
import type { FormState } from "@/lib/form";
import { ActionForm, Checkbox, Field, Select, SubmitButton, TextArea } from "./forms";

export function ConferenceForm({ action, c }: { action: (s: FormState, fd: FormData) => Promise<FormState>; c?: Conference }) {
  return (
    <ActionForm action={action} className="space-y-6">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="card space-y-4 p-6">
        <h2 className="font-semibold">Alapadatok</h2>
        <Field name="title" label="Cím" required defaultValue={c?.title} />
        <Field name="slug" label="URL-azonosító" defaultValue={c?.slug} hint="pl. digitalis-jovo-2027 – üresen hagyva a címből készül." />
        <Field name="subtitle" label="Alcím / rövid leírás" defaultValue={c?.subtitle} />
        <TextArea name="description" label="Részletes leírás" rows={8} required defaultValue={c?.description} />
        <Field name="coverImageUrl" label="Borítókép URL" type="url" defaultValue={c?.coverImageUrl} placeholder="https://" />
      </div>
      <div className="card grid gap-4 p-6 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Időpont és helyszín</h2>
        <Field name="startDate" label="Kezdés napja" type="date" required defaultValue={toInputDate(c?.startDate)} />
        <Field name="endDate" label="Zárás napja" type="date" required defaultValue={toInputDate(c?.endDate)} />
        <Field name="venue" label="Helyszín neve" defaultValue={c?.venue} placeholder="pl. Bálna Budapest" />
        <Field name="location" label="Város" defaultValue={c?.location} />
        <Field name="address" label="Cím" defaultValue={c?.address} className="sm:col-span-2" hint="Ebből készül a térkép és a Google Maps / Waze navigációs link." />
        <Field name="latitude" label="Szélesség (opcionális)" defaultValue={c?.latitude} placeholder="47.4875" hint="Pontos helyhez: Google Mapsben jobb klikk a helyre, és a megjelenő első számpár." />
        <Field name="longitude" label="Hosszúság (opcionális)" defaultValue={c?.longitude} placeholder="19.0700" />
      </div>
      <div className="card grid gap-4 p-6 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Jelentkezés</h2>
        <Select name="status" label="Állapot" defaultValue={c?.status ?? "DRAFT"} options={[{ value: "DRAFT", label: "Piszkozat (csak szervezők látják)" }, { value: "PUBLISHED", label: "Közzétéve" }, { value: "ARCHIVED", label: "Archivált" }]} />
        <Field name="capacity" label="Férőhely (fő)" type="number" defaultValue={c?.capacity} hint="Üresen hagyva korlátlan." />
        <Field name="registrationDeadline" label="Jelentkezési határidő" type="date" defaultValue={toInputDate(c?.registrationDeadline)} />
        <div className="flex items-end"><Checkbox name="registrationOpen" label="Jelentkezés nyitva" defaultChecked={c?.registrationOpen ?? true} /></div>
        <Field name="priceAmount" label="Részvételi díj" type="number" defaultValue={c?.priceAmount} hint="Tájékoztató jellegű; az online fizetés később bekapcsolható." />
        <Field name="priceCurrency" label="Pénznem" defaultValue={c?.priceCurrency ?? "HUF"} />
      </div>
      <SubmitButton>{c ? "Változások mentése" : "Konferencia létrehozása"}</SubmitButton>
    </ActionForm>
  );
}
