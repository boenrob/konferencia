import Link from "next/link";
import { ArrowRight, CalendarCheck, FileStack, MessagesSquare, ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { ConferenceCard } from "@/components/conference";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Home() {
  const upcoming = await db.conference.findMany({
    where: { status: "PUBLISHED", endDate: { gte: new Date() } },
    orderBy: { startDate: "asc" },
    take: 6,
  });
  const features = [
    { icon: CalendarCheck, title: "Egy fiók, minden esemény", text: "Egyszeri regisztrációval bármelyik konferenciára jelentkezhetsz, és bármikor lemondhatod." },
    { icon: FileStack, title: "Program és anyagok", text: "Részletes program, előadók, és az előadások anyagai – prezentáció, videó, jegyzet." },
    { icon: MessagesSquare, title: "Résztvevői közösség", text: "Privát üzenetek és moderált fórum a konferencia résztvevőinek zárt felületén." },
    { icon: ShieldCheck, title: "Te döntöd el, mit látnak", text: "Elérhetőségeidből csak azt osztjuk meg, amit engedélyezel: e-mail, telefon, WhatsApp, Viber." },
  ];
  return (
    <>
      <section className="relative overflow-hidden bg-brand-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(59,101,245,.45),transparent_55%)]" />
        <div className="container-page relative py-20 sm:py-28">
          <p className="mb-4 inline-flex rounded-full border border-white/20 bg-white/5 px-3 py-1 text-sm text-brand-100">Szakmai konferenciák egy helyen</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">Tudás, kapcsolatok, inspiráció – egyetlen platformon.</h1>
          <p className="mt-5 max-w-2xl text-lg text-brand-100">Fedezd fel a közelgő konferenciákat, jelentkezz pár kattintással, és kapcsolódj a többi résztvevőhöz.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/konferenciak" className="btn bg-white text-brand-900 hover:bg-brand-50">Konferenciák <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/regisztracio" className="btn border border-white/30 text-white hover:bg-white/10">Regisztráció</Link>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold">Közelgő konferenciák</h2>
            <p className="mt-1 text-slate-600">Válaszd ki, melyiken vennél részt.</p>
          </div>
          <Link href="/konferenciak" className="link hidden text-sm sm:inline">Összes megtekintése →</Link>
        </div>
        {upcoming.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{upcoming.map((c) => <ConferenceCard key={c.id} c={c} />)}</div>
        ) : (
          <EmptyState title="Jelenleg nincs meghirdetett konferencia" text="Nézz vissza hamarosan!" />
        )}
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="container-page grid gap-8 py-16 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><f.icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
