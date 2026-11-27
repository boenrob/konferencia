"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { saveUpload, storage } from "@/lib/storage";
import { str, type FormState } from "@/lib/form";
import { canEditTalkMaterials } from "@/services/materials";

const schema = z.object({
  talkId: z.string().min(1),
  kind: z.enum(["FILE", "VIDEO_LINK", "LINK", "TEXT"]),
  title: z.string().trim().min(1, "Adj címet az anyagnak.").max(200),
  visibility: z.enum(["PUBLIC", "PARTICIPANTS"]),
});

export async function addMaterialAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const parsed = schema.safeParse({ talkId: str(fd, "talkId"), kind: str(fd, "kind"), title: str(fd, "title"), visibility: str(fd, "visibility") || "PARTICIPANTS" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { talkId, kind, title, visibility } = parsed.data;
  if (!(await canEditTalkMaterials(user, talkId))) return { error: "Nincs jogosultságod." };
  const talk = await db.talk.findUniqueOrThrow({ where: { id: talkId }, include: { conference: true } });

  const data: Parameters<typeof db.material.create>[0]["data"] = { talkId, kind, title, visibility, uploadedById: user!.id };
  try {
    if (kind === "FILE") {
      const file = fd.get("file");
      if (!(file instanceof File) || file.size === 0) return { error: "Válassz ki egy fájlt." };
      Object.assign(data, await saveUpload(file, `conferences/${talk.conferenceId}/talks/${talkId}`));
    } else if (kind === "VIDEO_LINK" || kind === "LINK") {
      const url = str(fd, "url");
      if (!/^https?:\/\//i.test(url)) return { error: "Adj meg érvényes, http(s)://-sel kezdődő linket." };
      data.url = url;
    } else {
      const content = str(fd, "content");
      if (!content) return { error: "A szöveg nem lehet üres." };
      data.content = content;
    }
  } catch (e) {
    return { error: (e as Error).message };
  }
  await db.material.create({ data });
  revalidatePath(`/konferenciak/${talk.conference.slug}/eloadasok/${talkId}`);
  revalidatePath(`/admin/konferenciak/${talk.conferenceId}/program`);
  return { ok: true, message: "Anyag hozzáadva." };
}

export async function deleteMaterialAction(fd: FormData) {
  const user = await getCurrentUser();
  const material = await db.material.findUnique({ where: { id: str(fd, "id") }, include: { talk: { include: { conference: true } } } });
  if (!material || !(await canEditTalkMaterials(user, material.talkId))) return;
  if (material.storageKey) await storage().delete(material.storageKey).catch(() => {});
  await db.material.delete({ where: { id: material.id } });
  revalidatePath(`/konferenciak/${material.talk.conference.slug}/eloadasok/${material.talkId}`);
  revalidatePath(`/admin/konferenciak/${material.talk.conferenceId}/program`);
}
