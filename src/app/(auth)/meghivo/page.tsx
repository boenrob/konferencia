import Link from "next/link";
import { SetPasswordForm } from "@/components/set-password-form";
import { Alert } from "@/components/ui";
import { checkToken } from "@/lib/tokens";
import { db } from "@/lib/db";
import { acceptInviteAction } from "../actions";

export const metadata = { title: "Fiók aktiválása" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const record = token ? await checkToken(token, "INVITE") : null;
  const user = record ? await db.user.findUnique({ where: { id: record.userId } }) : null;
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold">Fiók aktiválása</h1>
      {user ? (
        <>
          <p className="mt-1 text-sm text-slate-600">Üdv, {user.name}! A szervezők felvettek a résztvevők közé. Állíts be egy jelszót a(z) <b>{user.email}</b> fiókhoz.</p>
          <div className="mt-6"><SetPasswordForm action={acceptInviteAction} token={token} cta="Fiók aktiválása" /></div>
        </>
      ) : (
        <div className="mt-6"><Alert tone="error">A meghívó érvénytelen vagy lejárt. <Link href="/elfelejtett-jelszo" className="link">Kérj jelszó-visszaállító linket</Link> ugyanerre a címre.</Alert></div>
      )}
    </div>
  );
}
