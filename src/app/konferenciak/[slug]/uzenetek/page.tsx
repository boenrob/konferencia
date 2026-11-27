import Link from "next/link";
import { requireConferenceMember } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";
import { conversations } from "@/services/community";
import { Avatar, EmptyState } from "@/components/ui";
import { avatarUrl } from "@/lib/avatar";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { conference, user } = await requireConferenceMember(slug);
  const list = await conversations(conference.id, user.id);
  return (
    <div className="max-w-3xl">
      <h2 className="mb-1 text-2xl font-bold">Üzenetek</h2>
      <p className="mb-6 text-sm text-slate-600">Privát üzenetek a konferencia résztvevőivel. Új üzenetet a <Link href={`/konferenciak/${slug}/resztvevok`} className="link">Résztvevők</Link> oldalról indíthatsz.</p>
      {list.length === 0 ? (
        <EmptyState title="Még nincs üzeneted" />
      ) : (
        <ul className="card divide-y divide-slate-100">
          {list.map((c) => (
            <li key={c.other.id}>
              <Link href={`/konferenciak/${slug}/uzenetek/${c.other.id}`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
                <Avatar name={c.other.name} src={avatarUrl(c.other)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate ${c.unread ? "font-bold" : "font-medium"}`}>{c.other.name}</p>
                    <span className="shrink-0 text-xs text-slate-500">{formatDateTime(c.last.createdAt)}</span>
                  </div>
                  <p className="truncate text-sm text-slate-500">{c.last.senderId === user.id ? "Te: " : ""}{c.last.body}</p>
                </div>
                {c.unread > 0 && <span className="rounded-full bg-brand-700 px-2 py-0.5 text-xs font-semibold text-white">{c.unread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
