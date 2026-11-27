import { ActionForm, Field, SubmitButton } from "./forms";
import type { FormState } from "@/lib/form";

export function SetPasswordForm({ action, token, cta }: { action: (s: FormState, fd: FormData) => Promise<FormState>; token: string; cta: string }) {
  return (
    <ActionForm action={action}>
      <input type="hidden" name="token" value={token} />
      <Field name="password" label="Új jelszó" type="password" required autoComplete="new-password" hint="Legalább 8 karakter." />
      <Field name="password2" label="Új jelszó még egyszer" type="password" required autoComplete="new-password" />
      <SubmitButton className="btn-primary w-full">{cta}</SubmitButton>
    </ActionForm>
  );
}
