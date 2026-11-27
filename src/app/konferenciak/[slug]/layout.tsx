import Link from "next/link";
import { CalendarDays, Lock, MapPin, Settings } from "lucide-react";
import { db } from "@/lib/db";
import { formatDateRange } from "@/lib/format";
import { loadConference } from "@/services/conference";
import { ConferenceNav } from "@/components/conference-nav";
import { Badge } from "@/components/ui";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await db.conference.findUnique({ where: { slug }, select: { title: true, subtitle: true } });
  return { title: c?.title, description: c?.subtitle ?? undefined };
}

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { conference: c, user, manager, participant, member } = await loadConference(slug);
  const unread = user && member ? await db.message.count({ where: { conferenceId: c.id, recipientId: user.id, readAt: null } }) : 0;
  return (
    <div>
      <section
        className="relative bg-brand-950 text-white"
        style={c.coverImageUrl ? { backgroundImage: `linear-gradient(to right, rgba(12,22,64,.95), rgba(12,22,64,.6)), url(${c.coverImageUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        {!c.coverImageUrl && <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(59,101,245,.4),transparent_60%)]" />}
        <div className="container-page relative py-12 sm:py-16">
          <div className="flex flex-wrap gap-2">
            {c.status === "DRAFT" && <Badge color="yellow">Piszkozat – csak a szervezők látják</Badge>}
            {participant && <Badge color="green">Jelentkeztél</Badge>}
          </div>
          <h1 className="mt-3 max-w-4xl text-3xl font-bold sm:text-4xl">{c.title}</h1>
          {c.subtitle && <p className="mt-3 max-w-3xl text-lg text-brand-100">{c.subtitle}</p>}
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-brand-100">
            <span className="flex items-center gap-2"><CalendarDays className="h-5 w-5" />{formatDateRange(c.startDate, c.endDate)}</span>
            {c.location && <span className="flex items-center gap-2"><MapPin className="h-5 w-5" />{[c.venue, c.location].filter(Boolean).join(", ")}</span>}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            {!participant && c.endDate >= new Date() && (
              <Link href={`/konferenciak/${slug}/jelentkezes`} className="btn bg-white text-brand-900 hover:bg-brand-50">Jelentkezem</Link>
            )}
            {member && (
              <Link href={`/konferenciak/${slug}/forum`} className="btn border border-white/30 text-white hover:bg-white/10"><Lock className="h-4 w-4" />Résztvevői felület</Link>
            )}
            {manager && (
              <Link href={`/admin/konferenciak/${c.id}`} className="btn border border-white/30 text-white hover:bg-white/10"><Settings className="h-4 w-4" />Kezelés</Link>
            )}
          </div>
        </div>
      </section>
      <div className="sticky top-16 z-20 border-b border-slate-200 bg-white">
        <div className="container-page"><ConferenceNav slug={slug} member={member} unread={unread} /></div>
      </div>
      <div className="container-page py-10">{children}</div>
    </div>
  );
}
