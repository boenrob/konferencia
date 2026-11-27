import Link from "next/link";
import { Alert } from "@/components/ui";
import { checkToken } from "@/lib/tokens";
import { db } from "@/lib/db";

export const metadata = { title: "E-mail megerősítése" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const record = token ? await checkToken(token, "VERIFY_EMAIL", true) : null;
  if (record) await db.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } });
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold">E-mail megerősítése</h1>
      <div className="mt-6 space-y-4">
        {record ? <Alert tone="success">Köszönjük, az e-mail címed megerősítve.</Alert> : <Alert tone="error">A link érvénytelen, lejárt vagy már felhasználták.</Alert>}
        <Link href="/fiokom" className="btn-primary">Tovább a fiókomhoz</Link>
      </div>
    </div>
  );
}
