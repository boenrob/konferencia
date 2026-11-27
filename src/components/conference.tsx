import Link from "next/link";
import { CalendarDays, Clock, FileText, MapPin, Users } from "lucide-react";
import type { Conference, Speaker } from "@prisma/client";
import { dayKey, formatDateRange, formatDayHeading, formatTime } from "@/lib/format";
import { talkTypeLabel } from "@/lib/labels";
import type { ProgramTalk } from "@/services/conference";
import { Avatar, Badge, EmptyState } from "./ui";

export function ConferenceCard({ c, count }: { c: Conference; count?: number }) {
  const past = c.endDate < new Date();
  return (
    <Link href={`/konferenciak/${c.slug}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div
        className="relative h-36 bg-gradient-to-br from-brand-800 via-brand-700 to-brand-500"
        style={c.coverImageUrl ? { backgroundImage: `linear-gradient(to top, rgba(12,22,64,.7), rgba(12,22,64,.1)), url(${c.coverImageUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        <div className="absolute bottom-3 left-4 flex gap-2">
          {past ? <Badge>Lezajlott</Badge> : c.registrationOpen ? <Badge color="green">Jelentkezés nyitva</Badge> : <Badge color="yellow">Jelentkezés zárva</Badge>}
          {c.status === "DRAFT" && <Badge color="yellow">Piszkozat</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-slate-900 group-hover:text-brand-800">{c.title}</h3>
        {c.subtitle && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{c.subtitle}</p>}
        <div className="mt-auto space-y-1.5 pt-4 text-sm text-slate-600">
          <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-brand-600" />{formatDateRange(c.startDate, c.endDate)}</p>
          {c.location && <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand-600" />{c.location}</p>}
          {count !== undefined && <p className="flex items-center gap-2"><Users className="h-4 w-4 text-brand-600" />{count} résztvevő</p>}
        </div>
      </div>
    </Link>
  );
}

export function SpeakerGrid({ speakers, compact = false }: { speakers: Speaker[]; compact?: boolean }) {
  if (speakers.length === 0) return <EmptyState title="Az előadók hamarosan" />;
  return (
    <div className={`grid gap-4 sm:grid-cols-2 ${compact ? "" : "lg:grid-cols-3"}`}>
      {speakers.map((s) => (
        <div key={s.id} id={`eloado-${s.id}`} className="card flex gap-4 p-5">
          {s.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.photoUrl} alt={s.name} className="h-16 w-16 shrink-0 rounded-full object-cover" />
          ) : (
            <Avatar name={s.name} size={64} />
          )}
          <div className="min-w-0 break-words">
            <p className="font-semibold">{s.name}</p>
            {(s.title || s.organization) && <p className="text-sm text-slate-600">{[s.title, s.organization].filter(Boolean).join(", ")}</p>}
            {s.bio && <p className="mt-2 line-clamp-4 text-sm text-slate-500">{s.bio}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProgramList({ talks, slug }: { talks: ProgramTalk[]; slug: string }) {
  if (talks.length === 0) return <EmptyState title="A program hamarosan" text="A részletes program feltöltés alatt." />;
  const days = new Map<string, ProgramTalk[]>();
  for (const t of talks) {
    const k = dayKey(t.startsAt);
    days.set(k, [...(days.get(k) ?? []), t]);
  }
  return (
    <div className="space-y-8">
      {[...days.entries()].map(([k, list]) => (
        <div key={k}>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-brand-800">{formatDayHeading(list[0].startsAt)}</h3>
          <ol className="card divide-y divide-slate-100">
            {list.map((t) => {
              const isBreak = t.type === "BREAK";
              return (
                <li key={t.id} className={`flex flex-col gap-2 p-4 sm:flex-row sm:gap-6 ${isBreak ? "bg-slate-50" : ""}`}>
                  <div className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-slate-700 sm:w-32 sm:items-start">
                    <Clock className="h-4 w-4 text-slate-400 sm:mt-0.5" />
                    {formatTime(t.startsAt)}–{formatTime(t.endsAt)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isBreak ? (
                        <span className="font-medium text-slate-600">{t.title}</span>
                      ) : (
                        <Link href={`/konferenciak/${slug}/eloadasok/${t.id}`} className="font-semibold text-slate-900 hover:text-brand-800 hover:underline">{t.title}</Link>
                      )}
                      {t.type !== "TALK" && !isBreak && <Badge color="blue">{talkTypeLabel[t.type]}</Badge>}
                      {t._count.materials > 0 && <span className="inline-flex items-center gap-1 text-xs text-slate-500"><FileText className="h-3.5 w-3.5" />{t._count.materials} anyag</span>}
                    </div>
                    {t.speakers.length > 0 && <p className="mt-1 text-sm text-slate-600">{t.speakers.map((s) => s.speaker.name).join(", ")}</p>}
                  </div>
                  {(t.room || t.track) && <div className="text-sm text-slate-500 sm:text-right">{[t.room, t.track].filter(Boolean).join(" · ")}</div>}
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
