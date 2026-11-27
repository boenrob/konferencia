import "server-only";
import { notFound, redirect } from "next/navigation";
import { db } from "./db";
import { getCurrentUser, type CurrentUser } from "./auth";

export async function isConferenceManager(user: CurrentUser | null, conferenceId: string) {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  const org = await db.conferenceOrganizer.findUnique({
    where: { conferenceId_userId: { conferenceId, userId: user.id } },
  });
  return !!org;
}

export async function isParticipant(userId: string, conferenceId: string) {
  const reg = await db.registration.findUnique({
    where: { conferenceId_userId: { conferenceId, userId } },
  });
  return reg?.status === "REGISTERED";
}

/** Zárt felülethez: aktív résztvevő vagy szervező/admin. */
export async function getConferenceAccess(conferenceId: string) {
  const user = await getCurrentUser();
  if (!user) return { user: null, manager: false, participant: false };
  const [manager, participant] = await Promise.all([
    isConferenceManager(user, conferenceId),
    isParticipant(user.id, conferenceId),
  ]);
  return { user, manager, participant };
}

export async function requireConferenceMember(slug: string) {
  const conference = await db.conference.findUnique({ where: { slug } });
  if (!conference) notFound();
  const access = await getConferenceAccess(conference.id);
  if (!access.user) redirect(`/belepes?next=${encodeURIComponent(`/konferenciak/${slug}/kozosseg`)}`);
  if (!access.manager && !access.participant) redirect(`/konferenciak/${slug}?zart=1`);
  return { conference, user: access.user, manager: access.manager };
}

export async function requireConferenceManager(conferenceId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/belepes");
  const conference = await db.conference.findUnique({ where: { id: conferenceId } });
  if (!conference) notFound();
  if (!(await isConferenceManager(user, conference.id))) redirect("/");
  return { conference, user };
}

/** Bármelyik konferencia szervezője vagy admin (admin menü megjelenítéséhez). */
export async function hasAnyManagement(user: CurrentUser | null) {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  return (await db.conferenceOrganizer.count({ where: { userId: user.id } })) > 0;
}
