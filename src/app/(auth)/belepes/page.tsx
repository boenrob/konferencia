import Link from "next/link";
import { ActionForm, Field, SubmitButton } from "@/components/forms";
import { loginAction } from "../actions";

export const metadata = { title: "Belépés" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold">Belépés</h1>
      <p className="mt-1 text-sm text-slate-600">Lépj be a fiókodba a jelentkezéseid és a résztvevői felület eléréséhez.</p>
      <div className="mt-6">
        <ActionForm action={loginAction}>
          <input type="hidden" name="next" value={next ?? ""} />
          <Field name="email" label="E-mail cím" type="email" required autoComplete="email" />
          <Field name="password" label="Jelszó" type="password" required autoComplete="current-password" />
          <div className="flex items-center justify-between">
            <Link href="/elfelejtett-jelszo" className="link text-sm">Elfelejtett jelszó</Link>
            <SubmitButton>Belépés</SubmitButton>
          </div>
        </ActionForm>
      </div>
      <p className="mt-6 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
        Még nincs fiókod? <Link href={`/regisztracio${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">Regisztrálj</Link>
      </p>
    </div>
  );
}
