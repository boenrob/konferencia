"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { appUrl, sendMail } from "@/lib/mail";
import { requireConferenceMember } from "@/lib/permissions";
import { saveUpload, storage } from "@/lib/storage";
import { str, type FormState } from "@/lib/form";
import { canMessage } from "@/services/community";

// ---------- Üzenetek ----------

export async function sendMessageAction(_: FormState, fd: FormData): Promise<FormState> {
  const slug = str(fd, "slug");
  const { conference, user, manager } = await requireConferenceMember(slug);
  const recipientId = str(fd, "recipientId");
  const body = str(fd, "body");
  if (!body) return { error: "Az üzenet nem lehet üres." };
  if (body.length > 5000) return { error: "Az üzenet túl hosszú (max. 5000 karakter)." };
  if (!(await canMessage(user.id, recipientId, conference.id, manager))) return { error: "Ennek a résztvevőnek nem küldhetsz üzenetet." };
  await db.message.create({ data: { conferenceId: conference.id, senderId: user.id, recipientId, body } });
  const recipient = await db.user.findUnique({ where: { id: recipientId } });
  if (recipient) {
    await sendMail({
      to: recipient.email,
      subject: `Új üzenet: ${user.name} (${conference.title})`,
      paragraphs: [`Kedves ${recipient.name}!`, `${user.name} üzenetet küldött neked a(z) „${conference.title}” konferencia résztvevői felületén.`],
      action: { label: "Üzenet megnyitása", url: appUrl(`/konferenciak/${slug}/uzenetek/${user.id}`) },
    });
  }
  revalidatePath(`/konferenciak/${slug}/uzenetek/${recipientId}`);
  return { ok: true };
}

// ---------- Fórum ----------

const topicSchema = z.object({
  title: z.string().trim().min(3, "A cím legalább 3 karakter.").max(200),
  body: z.string().trim().min(1, "Írj valamit a témához.").max(20000),
});

async function saveAttachments(fd: FormData, conferenceId: string, uploadedById: string) {
  const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > 10) throw new Error("Egyszerre legfeljebb 10 fájl csatolható.");
  const saved = [];
  for (const f of files) saved.push({ ...(await saveUpload(f, `conferences/${conferenceId}/forum`)), uploadedById });
  return saved;
}

export async function createTopicAction(_: FormState, fd: FormData): Promise<FormState> {
  const slug = str(fd, "slug");
  const { conference, user, manager } = await requireConferenceMember(slug);
  const parsed = topicSchema.safeParse({ title: str(fd, "title"), body: str(fd, "body") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  let attachments;
  try {
    attachments = await saveAttachments(fd, conference.id, user.id);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const topic = await db.forumTopic.create({
    data: { ...parsed.data, conferenceId: conference.id, authorId: user.id, status: manager ? "APPROVED" : "PENDING", attachments: { create: attachments } },
  });
  if (!manager) {
    const admins = await db.user.findMany({
      where: { OR: [{ role: "ADMIN" }, { organizerOf: { some: { conferenceId: conference.id } } }] },
      select: { email: true },
    });
    for (const a of admins) {
      await sendMail({
        to: a.email,
        subject: `Jóváhagyásra váró fórumtéma – ${conference.title}`,
        paragraphs: [`${user.name} új témát indítana: „${topic.title}”.`],
        action: { label: "Moderálás", url: appUrl(`/konferenciak/${slug}/forum/${topic.id}`) },
      });
    }
  }
  redirect(`/konferenciak/${slug}/forum/${topic.id}`);
}

export async function replyAction(_: FormState, fd: FormData): Promise<FormState> {
  const slug = str(fd, "slug");
  const { conference, user, manager } = await requireConferenceMember(slug);
  const topic = await db.forumTopic.findFirst({ where: { id: str(fd, "topicId"), conferenceId: conference.id } });
  if (!topic || topic.status !== "APPROVED") return { error: "A téma nem elérhető." };
  if (topic.locked && !manager) return { error: "A téma le van zárva." };
  const body = str(fd, "body");
  if (!body) return { error: "A hozzászólás nem lehet üres." };
  let attachments;
  try {
    attachments = await saveAttachments(fd, conference.id, user.id);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await db.forumPost.create({ data: { topicId: topic.id, authorId: user.id, body, attachments: { create: attachments } } });
  await db.forumTopic.update({ where: { id: topic.id }, data: { updatedAt: new Date() } });
  revalidatePath(`/konferenciak/${slug}/forum/${topic.id}`);
  return { ok: true };
}

async function managedTopic(fd: FormData) {
  const slug = str(fd, "slug");
  const { conference, manager } = await requireConferenceMember(slug);
  if (!manager) throw new Error("Nincs jogosultság.");
  const topic = await db.forumTopic.findFirstOrThrow({ where: { id: str(fd, "topicId"), conferenceId: conference.id }, include: { author: true } });
  return { slug, topic, conference };
}

export async function moderateTopicAction(fd: FormData) {
  const { slug, topic, conference } = await managedTopic(fd);
  const op = str(fd, "op");
  const data: Record<string, unknown> = {};
  if (op === "approve") data.status = "APPROVED";
  if (op === "reject") data.status = "REJECTED";
  if (op === "pin") data.pinned = !topic.pinned;
  if (op === "lock") data.locked = !topic.locked;
  await db.forumTopic.update({ where: { id: topic.id }, data });
  if (op === "approve" || op === "reject") {
    await sendMail({
      to: topic.author.email,
      subject: op === "approve" ? "Fórumtémád jóváhagyva" : "Fórumtémád elutasítva",
      paragraphs: [`Kedves ${topic.author.name}!`, `A(z) „${topic.title}” témát a szervezők ${op === "approve" ? "jóváhagyták, mostantól a résztvevők látják" : "nem hagyták jóvá"} (${conference.title}).`],
      action: { label: "Megnyitás", url: appUrl(`/konferenciak/${slug}/forum/${topic.id}`) },
    });
  }
  revalidatePath(`/konferenciak/${slug}/forum`);
  revalidatePath(`/konferenciak/${slug}/forum/${topic.id}`);
}

export async function deleteTopicAction(fd: FormData) {
  const { slug, topic } = await managedTopic(fd);
  const atts = await db.forumAttachment.findMany({ where: { OR: [{ topicId: topic.id }, { post: { topicId: topic.id } }] } });
  await Promise.all(atts.map((a) => storage().delete(a.storageKey).catch(() => {})));
  await db.forumTopic.delete({ where: { id: topic.id } });
  redirect(`/konferenciak/${slug}/forum`);
}

export async function deletePostAction(fd: FormData) {
  const slug = str(fd, "slug");
  const { conference, user, manager } = await requireConferenceMember(slug);
  const post = await db.forumPost.findUnique({ where: { id: str(fd, "postId") }, include: { topic: true, attachments: true } });
  if (!post || post.topic.conferenceId !== conference.id) return;
  if (!manager && post.authorId !== user.id) return;
  await Promise.all(post.attachments.map((a) => storage().delete(a.storageKey).catch(() => {})));
  await db.forumPost.delete({ where: { id: post.id } });
  revalidatePath(`/konferenciak/${slug}/forum/${post.topicId}`);
}
