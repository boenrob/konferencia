import Link from "next/link";
import { db } from "@/lib/db";
import { ConferenceCard } from "@/components/conference";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Konferenciák" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; mult?: string }> }) {
  const { q, mult } = await searchParams;
  const past = mult === "1";
  const now = new Date();
  const list = await db.conference.findMany({
    where: {
      status: { in: ["PUBLISHED", "ARCHIVED"] },
      endDate: past ? { lt: now } : { gte: now },
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { location: { contains: q, mode: "insensitive" } }, { subtitle: { contains: q, mode: "insensitive" } }] } : {}),
    },
    orderBy: { startDate: past ? "desc" : "asc" },
  });
  return (
    <div className="container-page py-12">
      <PageHeader title="Konferenciák" subtitle={past ? "Korábbi események és anyagaik" : "Közelgő és folyamatban lévő események"} />
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-lg bg-slate-200/60 p-1 text-sm">
          <Link href="/konferenciak" className={`rounded-md px-3 py-1.5 font-medium ${!past ? "bg-white shadow-sm" : "text-slate-600"}`}>Közelgő</Link>
          <Link href="/konferenciak?mult=1" className={`rounded-md px-3 py-1.5 font-medium ${past ? "bg-white shadow-sm" : "text-slate-600"}`}>Korábbi</Link>
        </div>
        <form className="flex gap-2">
          {past && <input type="hidden" name="mult" value="1" />}
          <input name="q" defaultValue={q} placeholder="Keresés cím vagy helyszín szerint" className="input sm:w-72" />
          <button className="btn-secondary">Keresés</button>
        </form>
      </div>
      {list.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => <ConferenceCard key={c.id} c={c} />)}</div>
      ) : (
        <EmptyState title="Nincs találat" />
      )}
    </div>
  );
}
