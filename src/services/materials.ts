import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth";
import { isConferenceManager } from "@/lib/permissions";

/** Feltölthet-e anyagot az adott előadáshoz: szervező/admin vagy az előadáshoz rendelt előadó saját fiókkal. */
export async function canEditTalkMaterials(user: CurrentUser | null, talkId: string) {
  if (!user) return false;
  const talk = await db.talk.findUnique({ where: { id: talkId }, include: { speakers: { include: { speaker: true } } } });
  if (!talk) return false;
  if (await isConferenceManager(user, talk.conferenceId)) return true;
  return talk.speakers.some((s) => s.speaker.userId === user.id);
}
