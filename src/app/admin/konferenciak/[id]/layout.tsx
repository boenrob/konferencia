import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireConferenceManager } from "@/lib/permissions";
import { conferenceStatusLabel } from "@/lib/labels";
import { Badge } from "@/components/ui";
import { AdminConferenceTabs } from "./tabs";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { conference: c, user } = await requireConferenceManager(id);
  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link href="/admin" className="text-sm text-slate-500 hover:text-slate-800">← Áttekintés</Link>
          <h1 className="mt-1 text-2xl font-bold">{c.title}</h1>
          <div className="mt-1"><Badge color={c.status === "PUBLISHED" ? "green" : c.status === "DRAFT" ? "yellow" : "gray"}>{conferenceStatusLabel[c.status]}</Badge></div>
        </div>
        <Link href={`/konferenciak/${c.slug}`} className="btn-secondary"><ExternalLink className="h-4 w-4" />Nyilvános oldal</Link>
      </div>
      <AdminConferenceTabs id={c.id} slug={c.slug} isAdmin={user.role === "ADMIN"} />
      <div className="mt-6">{children}</div>
    </div>
  );
}
