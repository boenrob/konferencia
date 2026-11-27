import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isConferenceManager } from "@/lib/permissions";

/** Konferencia betöltése slug alapján; piszkozatot csak szervező láthat. */
export const loadConference = cache(async (slug: string) => {
  const conference = await db.conference.findUnique({ where: { slug } });
  if (!conference) notFound();
  const user = await getCurrentUser();
  const manager = await isConferenceManager(user, conference.id);
  if (conference.status === "DRAFT" && !manager) notFound();
  const registration = user
    ? await db.registration.findUnique({ where: { conferenceId_userId: { conferenceId: conference.id, userId: user.id } } })
    : null;
  const participant = registration?.status === "REGISTERED";
  return { conference, user, manager, registration, participant, member: manager || participant };
});

export async function loadProgram(conferenceId: string) {
  return db.talk.findMany({
    where: { conferenceId },
    orderBy: [{ startsAt: "asc" }, { room: "asc" }],
    include: { speakers: { include: { speaker: true } }, _count: { select: { materials: true } } },
  });
}

export type ProgramTalk = Awaited<ReturnType<typeof loadProgram>>[number];
