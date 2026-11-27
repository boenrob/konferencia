import Link from "next/link";
import { ActionForm, Checkbox, Field, SubmitButton } from "@/components/forms";
import { ProfileFields } from "@/components/profile-fields";
import { signupAction } from "../actions";

export const metadata = { title: "Regisztráció" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold">Regisztráció</h1>
      <p className="mt-1 text-sm text-slate-600">Egy fiókkal bármelyik konferenciára jelentkezhetsz, és kezelheted a jelentkezéseidet.</p>
      <div className="mt-6">
        <ActionForm action={signupAction}>
          <input type="hidden" name="next" value={next ?? ""} />
          <Field name="email" label="E-mail cím" type="email" required autoComplete="email" />
          <Field name="password" label="Jelszó" type="password" required autoComplete="new-password" hint="Legalább 8 karakter." />
          <ProfileFields />
          <Checkbox name="acceptTerms" label={<>Elfogadom az <Link href="/adatvedelem" className="link" target="_blank">adatkezelési tájékoztatót</Link></>} />
          <SubmitButton className="btn-primary w-full">Fiók létrehozása</SubmitButton>
        </ActionForm>
      </div>
      <p className="mt-6 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
        Van már fiókod? <Link href="/belepes" className="link">Lépj be</Link>
      </p>
    </div>
  );
}
