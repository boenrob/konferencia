import Link from "next/link";
import { Mail, MessageCircle, Phone, Send } from "lucide-react";
import { db } from "@/lib/db";
import { requireConferenceMember } from "@/lib/permissions";
import { telUrl, viberUrl, whatsappUrl } from "@/lib/contact";
import { Avatar, Badge, EmptyState } from "@/components/ui";
import { FacebookIcon, LinkedinIcon } from "@/components/brand-icons";
import { avatarUrl } from "@/lib/avatar";

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string }> }) {
  const { slug } = await params;
  const { q } = await searchParams;
  const { conference, user, manager } = await requireConferenceMember(slug);
  const regs = await db.registration.findMany({
    where: {
      conferenceId: conference.id,
      status: "REGISTERED",
      ...(manager ? {} : { OR: [{ showInDirectory: true }, { userId: user.id }] }),
      ...(q ? { user: { OR: [{ name: { contains: q, mode: "insensitive" } }, { organization: { contains: q, mode: "insensitive" } }] } } : {}),
    },
    include: { user: true },
    orderBy: { user: { name: "asc" } },
  });
  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Résztvevők</h2>
          <p className="text-sm text-slate-600">Az elérhetőségek a résztvevők saját beállításai szerint jelennek meg.{manager && " Szervezőként minden résztvevőt látsz."}</p>
        </div>
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Név vagy szervezet" className="input sm:w-64" />
          <button className="btn-secondary">Keresés</button>
        </form>
      </div>
      {regs.length === 0 ? (
        <EmptyState title="Nincs megjeleníthető résztvevő" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {regs.map(({ user: u, ...r }) => {
            const self = u.id === user.id;
            const showAll = manager;
            const contacts = [
              (showAll || r.showEmail) && { icon: Mail, label: u.email, href: `mailto:${u.email}` },
              (showAll || r.showPhone) && u.phone && { icon: Phone, label: u.phone, href: telUrl(u.phone) },
              (showAll || r.showWhatsapp) && u.whatsapp && { icon: MessageCircle, label: `WhatsApp: ${u.whatsapp}`, href: whatsappUrl(u.whatsapp) },
              (showAll || r.showViber) && u.viber && { icon: MessageCircle, label: `Viber: ${u.viber}`, href: viberUrl(u.viber) },
              (showAll || r.showLinkedin) && u.linkedinUrl && { icon: LinkedinIcon, label: "LinkedIn profil", href: u.linkedinUrl, external: true },
              (showAll || r.showFacebook) && u.facebookUrl && { icon: FacebookIcon, label: "Facebook profil", href: u.facebookUrl, external: true },
            ].filter(Boolean) as { icon: React.ComponentType<{ className?: string }>; label: string; href: string; external?: boolean }[];
            return (
              <div key={u.id} className="card flex flex-col p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={u.name} size={56} src={avatarUrl(u)} />
                  <div className="min-w-0">
                    <p className="font-semibold">{u.name} {self && <Badge color="blue">Te</Badge>}</p>
                    {(u.jobTitle || u.organization) && <p className="text-sm text-slate-600">{[u.jobTitle, u.organization].filter(Boolean).join(", ")}</p>}
                    {manager && !r.showInDirectory && <Badge color="yellow">Rejtett a listában</Badge>}
                  </div>
                </div>
                {u.bio && <p className="mt-3 line-clamp-3 text-sm text-slate-500">{u.bio}</p>}
                {contacts.length > 0 && (
                  <ul className="mt-3 space-y-1 text-sm">
                    {contacts.map((c) => (
                      <li key={c.href}><a href={c.href} {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex items-center gap-2 text-slate-700 hover:text-brand-800"><c.icon className="h-4 w-4 shrink-0 text-slate-400" /><span className="truncate">{c.label}</span></a></li>
                    ))}
                  </ul>
                )}
                {!self && (
                  <div className="mt-auto pt-4">
                    <Link href={`/konferenciak/${slug}/uzenetek/${u.id}`} className="btn-secondary btn-sm"><Send className="h-4 w-4" />Üzenet</Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
