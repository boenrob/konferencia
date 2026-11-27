"use client";

import { useState } from "react";
import { addMaterialAction } from "@/app/actions/materials";
import { ActionForm, Field, Select, SubmitButton, TextArea } from "./forms";

export function MaterialForm({ talkId }: { talkId: string }) {
  const [kind, setKind] = useState("FILE");
  return (
    <ActionForm action={addMaterialAction} resetOnSuccess>
      <input type="hidden" name="talkId" value={talkId} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor={`kind-${talkId}`}>Típus</label>
          <select id={`kind-${talkId}`} name="kind" className="input" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="FILE">Fájl (prezentáció, PDF, videó…)</option>
            <option value="VIDEO_LINK">Videó link (YouTube, Vimeo)</option>
            <option value="LINK">Egyéb link</option>
            <option value="TEXT">Szöveg / jegyzet</option>
          </select>
        </div>
        <Field name="title" label="Cím" required className="sm:col-span-1" placeholder="pl. Prezentáció (PDF)" />
        <Select name="visibility" label="Ki láthatja?" defaultValue="PARTICIPANTS" options={[{ value: "PARTICIPANTS", label: "Csak a résztvevők" }, { value: "PUBLIC", label: "Mindenki (nyilvános)" }]} />
      </div>
      {kind === "FILE" && (
        <div>
          <label className="label" htmlFor={`file-${talkId}`}>Fájl</label>
          <input id={`file-${talkId}`} type="file" name="file" required className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-800" />
          <p className="mt-1 text-xs text-slate-500">Nagyobb videókhoz javasolt a YouTube/Vimeo link.</p>
        </div>
      )}
      {(kind === "VIDEO_LINK" || kind === "LINK") && <Field name="url" label="URL" type="url" required placeholder="https://" />}
      {kind === "TEXT" && <TextArea name="content" label="Szöveg" rows={6} required />}
      <SubmitButton pendingText="Feltöltés…">Anyag hozzáadása</SubmitButton>
    </ActionForm>
  );
}
