import Link from "next/link";
import { CalendarDays, MapPin, Ticket, Users } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatDateRange } from "@/lib/format";
import { loadConference, loadProgram } from "@/services/conference";
import { registrationBlocker } from "@/services/registration";
import { ProgramList, SpeakerGrid } from "@/components/conference";
import { Alert } from "@/components/ui";
import { VenueMap } from "@/components/venue-map";
import { hasPlace } from "@/lib/maps";

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ zart?: string; jelentkezve?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const { conference: c, participant, registration } = await loadConference(slug);
  const [speakers, talks, count, blocker] = await Promise.all([
    db.speaker.findMany({ where: { conferenceId: c.id }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], take: 6 }),
    loadProgram(c.id),
    db.registration.count({ where: { conferenceId: c.id, status: "REGISTERED" } }),
    registrationBlocker(c),
  ]);
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
      <div className="space-y-12">
        {sp.jelentkezve && <Alert tone="success">Sikeres jelentkezés! Visszaigazolást küldtünk e-mailben. Mostantól eléred a résztvevői felületet.</Alert>}
        {sp.zart && <Alert tone="warning">A résztvevői felület csak a konferenciára jelentkezettek számára érhető el.</Alert>}
        <section>
          <h2 className="mb-4 text-xl font-bold">A konferenciáról</h2>
          <div className="prose-text">{c.description}</div>
        </section>
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">Program</h2>
            <Link href={`/konferenciak/${slug}/program`} className="link text-sm">Teljes program →</Link>
          </div>
          <ProgramList talks={talks.slice(0, 8)} slug={slug} />
        </section>
        {hasPlace(c) && (
          <section id="helyszin">
            <h2 className="mb-4 text-xl font-bold">Helyszín és megközelítés</h2>
            <VenueMap c={c} />
          </section>
        )}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">Előadók</h2>
            <Link href={`/konferenciak/${slug}/eloadok`} className="link text-sm">Összes előadó →</Link>
          </div>
          <SpeakerGrid speakers={speakers} compact />
        </section>
      </div>
      <aside className="order-first space-y-4 lg:order-none lg:sticky lg:top-36 lg:self-start">
        <div className="card p-5">
          <h3 className="font-semibold">Részletek</h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex gap-3"><CalendarDays className="h-5 w-5 shrink-0 text-brand-600" /><div><dt className="text-slate-500">Időpont</dt><dd className="font-medium">{formatDateRange(c.startDate, c.endDate)}</dd></div></div>
            {(c.venue || c.location || c.address) && (
              <div className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-brand-600" /><div><dt className="text-slate-500">Helyszín</dt><dd className="font-medium">{c.venue}</dd><dd>{[c.address, c.location].filter(Boolean).join(", ")}</dd><dd><a href="#helyszin" className="link text-xs">Térkép és navigáció ↓</a></dd></div></div>
            )}
            <div className="flex gap-3"><Users className="h-5 w-5 shrink-0 text-brand-600" /><div><dt className="text-slate-500">Résztvevők</dt><dd className="font-medium">{count}{c.capacity ? ` / ${c.capacity} fő` : " fő"}</dd></div></div>
            {c.priceAmount ? (
              <div className="flex gap-3"><Ticket className="h-5 w-5 shrink-0 text-brand-600" /><div><dt className="text-slate-500">Részvételi díj</dt><dd className="font-medium">{c.priceAmount.toLocaleString("hu-HU")} {c.priceCurrency}</dd></div></div>
            ) : null}
          </dl>
          <div className="mt-5 border-t border-slate-100 pt-5">
            {participant ? (
              <div className="space-y-3">
                <Alert tone="success">Jelentkezésed rögzítve.</Alert>
                <Link href="/fiokom" className="btn-secondary w-full">Jelentkezéseim kezelése</Link>
              </div>
            ) : blocker ? (
              <Alert tone="warning">{blocker}</Alert>
            ) : (
              <>
                <Link href={`/konferenciak/${slug}/jelentkezes`} className="btn-primary w-full">{registration?.status === "CANCELLED" ? "Újra jelentkezem" : "Jelentkezem"}</Link>
                {c.registrationDeadline && <p className="mt-2 text-center text-xs text-slate-500">Jelentkezési határidő: {formatDate(c.registrationDeadline)}</p>}
              </>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
