import Link from "next/link";
import { ActionForm, Field, SubmitButton } from "@/components/forms";
import { requestPasswordResetAction } from "../actions";

export const metadata = { title: "Elfelejtett jelszó" };

export default function Page() {
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold">Elfelejtett jelszó</h1>
      <p className="mt-1 text-sm text-slate-600">Add meg az e-mail címed, és küldünk egy linket az új jelszó beállításához.</p>
      <div className="mt-6">
        <ActionForm action={requestPasswordResetAction}>
          <Field name="email" label="E-mail cím" type="email" required />
          <SubmitButton className="btn-primary w-full">Link küldése</SubmitButton>
        </ActionForm>
      </div>
      <p className="mt-6 text-center text-sm"><Link href="/belepes" className="link">Vissza a belépéshez</Link></p>
    </div>
  );
}
