import { db } from "@/lib/db";
import { getConferenceAccess } from "@/lib/permissions";
import { serveStoredFile } from "@/lib/serve-file";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await db.forumAttachment.findUnique({
    where: { id },
    include: { topic: true, post: { include: { topic: true } } },
  });
  const topic = a?.topic ?? a?.post?.topic;
  if (!a || !topic) return new Response("Nem található.", { status: 404 });
  const access = await getConferenceAccess(topic.conferenceId);
  const canSee = access.manager || (access.participant && (topic.status === "APPROVED" || topic.authorId === access.user?.id));
  if (!canSee) return new Response("Nincs jogosultság.", { status: 403 });
  const inline = new URL(req.url).searchParams.get("inline") === "1";
  return serveStoredFile(a.storageKey, a.fileName, a.mimeType, inline);
}
