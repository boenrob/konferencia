"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionForm, Checkbox, Field, SubmitButton, TextArea } from "@/components/forms";
import { ProfileFields } from "@/components/profile-fields";
import { VisibilityFields } from "@/components/visibility-fields";
import { applyAction } from "../actions";

type U = { name: string; email: string; organization: string | null; jobTitle: string | null; phone: string | null; whatsapp: string | null; viber: string | null; linkedinUrl: string | null; facebookUrl: string | null };
type V = { showInDirectory: boolean; showEmail: boolean; showPhone: boolean; showWhatsapp: boolean; showViber: boolean; showLinkedin: boolean; showFacebook: boolean };

export function ApplyForm({ conferenceId, user, visibility }: { conferenceId: string; user: U | null; visibility?: V }) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  return (
    <ActionForm action={applyAction} className="space-y-6">
      <input type="hidden" name="conferenceId" value={conferenceId} />
      <input type="hidden" name="mode" value={user ? "user" : mode} />
      {user ? (
        <>
          <p className="text-sm text-slate-600">Bejelentkezve: <b>{user.name}</b> ({user.email}). Ellenőrizd az elérhetőségeidet:</p>
          <ProfileFields user={user} />
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-sm">
            <button type="button" onClick={() => setMode("signup")} className={`rounded-md py-2 font-medium ${mode === "signup" ? "bg-white shadow-sm" : "text-slate-600"}`}>Új vagyok</button>
            <button type="button" onClick={() => setMode("login")} className={`rounded-md py-2 font-medium ${mode === "login" ? "bg-white shadow-sm" : "text-slate-600"}`}>Van már fiókom</button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="email" label="E-mail cím" type="email" required autoComplete="email" />
            <Field name="password" label="Jelszó" type="password" required autoComplete={mode === "signup" ? "new-password" : "current-password"} hint={mode === "signup" ? "Legalább 8 karakter. Ezzel a fiókkal később más konferenciákra is jelentkezhetsz." : undefined} />
          </div>
          {mode === "login" && <p className="-mt-3 text-sm"><Link href="/elfelejtett-jelszo" className="link">Elfelejtett jelszó</Link></p>}
          {mode === "signup" && <ProfileFields />}
        </>
      )}
      <VisibilityFields value={visibility} />
      <TextArea name="note" label="Megjegyzés a szervezőknek" rows={2} placeholder="pl. étkezési igény, kérdés" />
      {!user && mode === "signup" && (
        <Checkbox name="acceptTerms" label={<>Elfogadom az <Link href="/adatvedelem" className="link" target="_blank">adatkezelési tájékoztatót</Link></>} />
      )}
      <SubmitButton className="btn-primary w-full">{user ? "Jelentkezés elküldése" : mode === "signup" ? "Regisztráció és jelentkezés" : "Belépés és jelentkezés"}</SubmitButton>
    </ActionForm>
  );
}
