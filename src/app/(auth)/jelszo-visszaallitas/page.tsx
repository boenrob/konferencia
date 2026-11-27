import Link from "next/link";
import { SetPasswordForm } from "@/components/set-password-form";
import { Alert } from "@/components/ui";
import { checkToken } from "@/lib/tokens";
import { resetPasswordAction } from "../actions";

export const metadata = { title: "Új jelszó" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const valid = token && (await checkToken(token, "RESET_PASSWORD"));
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold">Új jelszó beállítása</h1>
      <div className="mt-6">
        {valid ? (
          <SetPasswordForm action={resetPasswordAction} token={token} cta="Jelszó mentése" />
        ) : (
          <Alert tone="error">A link érvénytelen vagy lejárt. <Link href="/elfelejtett-jelszo" className="link">Kérj újat</Link>.</Alert>
        )}
      </div>
    </div>
  );
}
