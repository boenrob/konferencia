import "server-only";
import type { Conference } from "@prisma/client";
import { db } from "@/lib/db";

export type Visibility = {
  showInDirectory: boolean;
  showEmail: boolean;
  showPhone: boolean;
  showWhatsapp: boolean;
  showViber: boolean;
  showLinkedin?: boolean;
  showFacebook?: boolean;
};

export async function activeRegistrationCount(conferenceId: string) {
  return db.registration.count({ where: { conferenceId, status: "REGISTERED" } });
}

/** Megmondja, lehet-e most jelentkezni; ha nem, a hibaüzenetet adja vissza. */
export async function registrationBlocker(conf: Conference): Promise<string | null> {
  if (conf.status !== "PUBLISHED") return "Ez a konferencia jelenleg nem nyitott.";
  if (!conf.registrationOpen) return "A jelentkezés jelenleg le van zárva.";
  if (conf.registrationDeadline && conf.registrationDeadline < new Date()) return "A jelentkezési határidő lejárt.";
  if (conf.endDate < new Date()) return "A konferencia már véget ért.";
  if (conf.capacity && (await activeRegistrationCount(conf.id)) >= conf.capacity) return "A konferencia betelt.";
  return null;
}

export async function registerUser(opts: {
  conference: Conference;
  userId: string;
  visibility: Visibility;
  note?: string | null;
  source?: string;
  skipChecks?: boolean;
}) {
  const { conference, userId, visibility } = opts;
  const existing = await db.registration.findUnique({
    where: { conferenceId_userId: { conferenceId: conference.id, userId } },
  });
  if (existing?.status === "REGISTERED") return { registration: existing, created: false };
  if (!opts.skipChecks) {
    const blocker = await registrationBlocker(conference);
    if (blocker) throw new Error(blocker);
  }
  const paymentStatus = conference.priceAmount ? "PENDING" : "NOT_REQUIRED";
  const registration = existing
    ? await db.registration.update({
        where: { id: existing.id },
        data: { status: "REGISTERED", cancelledAt: null, ...visibility, note: opts.note ?? existing.note, paymentStatus },
      })
    : await db.registration.create({
        data: { conferenceId: conference.id, userId, ...visibility, note: opts.note, source: opts.source ?? "web", paymentStatus },
      });
  return { registration, created: true };
}

export async function cancelRegistration(registrationId: string) {
  return db.registration.update({
    where: { id: registrationId },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });
}
