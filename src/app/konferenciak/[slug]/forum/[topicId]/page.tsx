import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock, Pin } from "lucide-react";
import { db } from "@/lib/db";
import { requireConferenceMember } from "@/lib/permissions";
import { formatDateTime } from "@/lib/format";
import { topicStatusLabel } from "@/lib/labels";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { AttachmentList, FileInput } from "@/components/attachments";
import { Alert, Avatar, Badge } from "@/components/ui";
import { ForumConferenceLabel } from "@/components/forum-label";
import { avatarUrl } from "@/lib/avatar";
import { deletePostAction, deleteTopicAction, moderateTopicAction, replyAction } from "../../community-actions";

export default async function Page({ params }: { params: Promise<{ slug: string; topicId: string }> }) {
  const { slug, topicId } = await params;
  const { conference, user, manager } = await requireConferenceMember(slug);
  const topic = await db.forumTopic.findFirst({
    where: { id: topicId, conferenceId: conference.id },
    include: {
      author: true,
      attachments: true,
      posts: { orderBy: { createdAt: "asc" }, include: { author: true, attachments: true } },
    },
  });
  if (!topic || (topic.status !== "APPROVED" && !manager && topic.authorId !== user.id)) notFound();
  const h = { slug, topicId: topic.id };
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <nav className="flex flex-wrap items-center gap-1 text-sm text-slate-600" aria-label="Morzsamenü">
        <Link href={`/konferenciak/${slug}`} className="hover:text-slate-900">{conference.title}</Link>
        <span>›</span>
        <Link href={`/konferenciak/${slug}/forum`} className="inline-flex items-center gap-1 hover:text-slate-900"><ArrowLeft className="h-4 w-4" />Fórum</Link>
      </nav>

      {manager && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
          <span className="mr-2 text-sm font-medium text-slate-600">Moderálás:</span>
          {topic.status !== "APPROVED" && <ConfirmButton action={moderateTopicAction} hidden={{ ...h, op: "approve" }} className="btn-primary btn-sm">Jóváhagyás</ConfirmButton>}
          {topic.status === "PENDING" && <ConfirmButton action={moderateTopicAction} hidden={{ ...h, op: "reject" }} className="btn-secondary btn-sm">Elutasítás</ConfirmButton>}
          <ConfirmButton action={moderateTopicAction} hidden={{ ...h, op: "pin" }}>{topic.pinned ? "Kiemelés le" : "Kiemelés"}</ConfirmButton>
          <ConfirmButton action={moderateTopicAction} hidden={{ ...h, op: "lock" }}>{topic.locked ? "Feloldás" : "Lezárás"}</ConfirmButton>
          <ConfirmButton action={deleteTopicAction} hidden={h} confirm="Biztosan törlöd a témát az összes hozzászólással?" className="btn-ghost btn-sm text-red-600">Törlés</ConfirmButton>
        </div>
      )}

      <article className="card p-6">
        <div className="flex flex-wrap items-center gap-2">
          <ForumConferenceLabel title={conference.title} />
          {topic.pinned && <Pin className="h-4 w-4 text-accent-500" />}
          {topic.locked && <Lock className="h-4 w-4 text-slate-400" />}
          {topic.status !== "APPROVED" && <Badge color={topic.status === "PENDING" ? "yellow" : "red"}>{topicStatusLabel[topic.status]}</Badge>}
        </div>
        <h2 className="mt-1 text-2xl font-bold">{topic.title}</h2>
        <div className="mt-3 flex items-center gap-2 text-sm text-slate-500"><Avatar name={topic.author.name} size={28} src={avatarUrl(topic.author)} />{topic.author.name} · {formatDateTime(topic.createdAt)}</div>
        <div className="prose-text mt-5">{topic.body}</div>
        <AttachmentList items={topic.attachments} />
      </article>

      {topic.posts.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold">{topic.posts.length} hozzászólás</h3>
          {topic.posts.map((p) => (
            <div key={p.id} className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm"><Avatar name={p.author.name} size={28} src={avatarUrl(p.author)} /><span className="font-medium">{p.author.name}</span><span className="text-slate-400">{formatDateTime(p.createdAt)}</span></div>
                {(manager || p.authorId === user.id) && <ConfirmButton action={deletePostAction} hidden={{ slug, postId: p.id }} confirm="Törlöd a hozzászólást?" className="btn-ghost btn-sm text-red-600">Törlés</ConfirmButton>}
              </div>
              <p className="prose-text mt-3 text-sm">{p.body}</p>
              <AttachmentList items={p.attachments} />
            </div>
          ))}
        </div>
      )}

      {topic.status === "APPROVED" && (!topic.locked || manager) ? (
        <div className="card p-5">
          <h3 className="mb-3 font-semibold">Hozzászólás</h3>
          <ActionForm action={replyAction} resetOnSuccess>
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="topicId" value={topic.id} />
            <textarea name="body" rows={4} required className="input" placeholder="Írd le a gondolataidat…" />
            <FileInput />
            <SubmitButton pendingText="Küldés…">Hozzászólás küldése</SubmitButton>
          </ActionForm>
        </div>
      ) : topic.locked ? (
        <Alert>A téma le van zárva, új hozzászólás nem írható.</Alert>
      ) : topic.status === "PENDING" ? (
        <Alert tone="warning">A téma jóváhagyásra vár. Jóváhagyás után lehet hozzászólni.</Alert>
      ) : null}
    </div>
  );
}
