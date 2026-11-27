import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireConferenceMember } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";
import { canMessage } from "@/services/community";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Avatar } from "@/components/ui";
import { avatarUrl } from "@/lib/avatar";
import { sendMessageAction } from "../../community-actions";
import { AutoScroll } from "./auto-scroll";

export default async function Page({ params }: { params: Promise<{ slug: string; userId: string }> }) {
  const { slug, userId } = await params;
  const { conference, user, manager } = await requireConferenceMember(slug);
  const other = await db.user.findUnique({ where: { id: userId }, select: { id: true, name: true, organization: true, avatarKey: true } });
  if (!other) notFound();
  const messages = await db.message.findMany({
    where: { conferenceId: conference.id, OR: [{ senderId: user.id, recipientId: other.id }, { senderId: other.id, recipientId: user.id }] },
    orderBy: { createdAt: "asc" },
  });
  if (messages.length === 0 && !(await canMessage(user.id, other.id, conference.id, manager))) notFound();
  await db.message.updateMany({ where: { conferenceId: conference.id, senderId: other.id, recipientId: user.id, readAt: null }, data: { readAt: new Date() } });
  const allowed = await canMessage(user.id, other.id, conference.id, manager);
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/konferenciak/${slug}/uzenetek`} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4" />Összes üzenet</Link>
      <div className="card flex flex-col">
        <div className="flex items-center gap-3 border-b border-slate-100 p-4">
          <Avatar name={other.name} src={avatarUrl(other)} />
          <div><p className="font-semibold">{other.name}</p>{other.organization && <p className="text-sm text-slate-500">{other.organization}</p>}</div>
        </div>
        <div id="thread" className="max-h-[60vh] min-h-48 space-y-3 overflow-y-auto bg-slate-50 p-4">
          {messages.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Még nincs üzenet. Írj elsőként!</p>}
          {messages.map((m) => {
            const mine = m.senderId === user.id;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm shadow-sm ${mine ? "bg-brand-700 text-white" : "bg-white text-slate-800"}`}>
                  <p className="whitespace-pre-line">{m.body}</p>
                  <p className={`mt-1 text-[11px] ${mine ? "text-brand-100" : "text-slate-400"}`}>{formatDateTime(m.createdAt)}{mine && m.readAt ? " · olvasva" : ""}</p>
                </div>
              </div>
            );
          })}
        </div>
        <AutoScroll count={messages.length} />
        <div className="border-t border-slate-100 p-4">
          {allowed ? (
            <ActionForm action={sendMessageAction} resetOnSuccess className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="recipientId" value={other.id} />
              <textarea name="body" rows={2} required placeholder="Írj üzenetet…" className="input flex-1" />
              <SubmitButton pendingText="Küldés…">Küldés</SubmitButton>
            </ActionForm>
          ) : (
            <Alert tone="warning">Ennek a felhasználónak jelenleg nem küldhetsz üzenetet.</Alert>
          )}
        </div>
      </div>
    </div>
  );
}
