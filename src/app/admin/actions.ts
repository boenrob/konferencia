"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import { requireConferenceManager } from "@/lib/permissions";
import { bool, emailSchema, optStr, str, zodErrors, type FormState } from "@/lib/form";
import { slugify } from "@/lib/format";
import { parseLocalDateTime } from "@/lib/timezone";
import { appUrl, sendMail } from "@/lib/mail";
import { issueToken } from "@/lib/tokens";
import { parseImportFile } from "@/lib/import-parse";
import { cancelRegistration, registerUser } from "@/services/registration";

// ---------------- Konferencia ----------------

const conferenceSchema = z
  .object({
    title: z.string().trim().min(3, "Legalább 3 karakter.").max(200),
    slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Csak kisbetű, szám és kötőjel.").min(3).max(80),
    subtitle: z.string().max(300).nullable(),
    description: z.string().trim().min(1, "Kötelező mező."),
    location: z.string().max(200).nullable(),
    venue: z.string().max(200).nullable(),
    address: z.string().max(300).nullable(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Kötelező dátum."),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Kötelező dátum."),
    coverImageUrl: z.string().url("Érvénytelen URL.").nullable(),
    capacity: z.coerce.number().int().positive().nullable(),
    registrationOpen: z.boolean(),
    registrationDeadline: z.string().nullable(),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
    priceAmount: z.coerce.number().int().nonnegative().nullable(),
    priceCurrency: z.string().max(5).nullable(),
    latitude: z.coerce.number().min(-90, "Érvénytelen szélesség.").max(90, "Érvénytelen szélesség.").nullable(),
    longitude: z.coerce.number().min(-180, "Érvénytelen hosszúság.").max(180, "Érvénytelen hosszúság.").nullable(),
  })
  .refine((d) => d.endDate >= d.startDate, { message: "A záró dátum nem lehet korábbi a kezdésnél.", path: ["endDate"] });

function conferenceFromForm(fd: FormData) {
  const title = str(fd, "title");
  return {
    title,
    slug: str(fd, "slug") || slugify(title),
    subtitle: optStr(fd, "subtitle"),
    description: str(fd, "description"),
    location: optStr(fd, "location"),
    venue: optStr(fd, "venue"),
    address: optStr(fd, "address"),
    startDate: str(fd, "startDate"),
    endDate: str(fd, "endDate"),
    coverImageUrl: optStr(fd, "coverImageUrl"),
    capacity: optStr(fd, "capacity"),
    registrationOpen: bool(fd, "registrationOpen"),
    registrationDeadline: optStr(fd, "registrationDeadline"),
    status: str(fd, "status") || "DRAFT",
    priceAmount: optStr(fd, "priceAmount"),
    priceCurrency: optStr(fd, "priceCurrency"),
    latitude: optStr(fd, "latitude")?.replace(",", ".") ?? null,
    longitude: optStr(fd, "longitude")?.replace(",", ".") ?? null,
  };
}

function toDbConference(d: z.infer<typeof conferenceSchema>) {
  return {
    ...d,
    startDate: parseLocalDateTime(`${d.startDate}T00:00`),
    endDate: parseLocalDateTime(`${d.endDate}T23:59`),
    registrationDeadline: d.registrationDeadline ? parseLocalDateTime(d.registrationDeadline.length === 10 ? `${d.registrationDeadline}T23:59` : d.registrationDeadline) : null,
  };
}

export async function createConferenceAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const parsed = conferenceSchema.safeParse(conferenceFromForm(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  if (await db.conference.findUnique({ where: { slug: parsed.data.slug } })) return { error: "Ez az URL-azonosító már foglalt.", fieldErrors: { slug: "Foglalt" } };
  const c = await db.conference.create({ data: { ...toDbConference(parsed.data), organizers: { create: { userId: user.id } } } });
  redirect(`/admin/konferenciak/${c.id}?uj=1`);
}

export async function updateConferenceAction(_: FormState, fd: FormData): Promise<FormState> {
  const { conference } = await requireConferenceManager(str(fd, "id"));
  const parsed = conferenceSchema.safeParse(conferenceFromForm(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  const clash = await db.conference.findUnique({ where: { slug: parsed.data.slug } });
  if (clash && clash.id !== conference.id) return { error: "Ez az URL-azonosító már foglalt.", fieldErrors: { slug: "Foglalt" } };
  await db.conference.update({ where: { id: conference.id }, data: toDbConference(parsed.data) });
  revalidatePath("/", "layout");
  return { ok: true, message: "Mentve." };
}

export async function deleteConferenceAction(fd: FormData) {
  await requireAdmin();
  await db.conference.delete({ where: { id: str(fd, "id") } });
  redirect("/admin");
}

// ---------------- Előadók ----------------

const speakerSchema = z.object({
  name: z.string().trim().min(2, "Add meg a nevet.").max(120),
  title: z.string().max(200).nullable(),
  organization: z.string().max(200).nullable(),
  bio: z.string().max(5000).nullable(),
  photoUrl: z.string().url("Érvénytelen URL.").nullable(),
  sortOrder: z.coerce.number().int().default(0),
  userEmail: z.string().nullable(),
});

export async function saveSpeakerAction(_: FormState, fd: FormData): Promise<FormState> {
  const { conference } = await requireConferenceManager(str(fd, "conferenceId"));
  const parsed = speakerSchema.safeParse({
    name: str(fd, "name"), title: optStr(fd, "title"), organization: optStr(fd, "organization"), bio: optStr(fd, "bio"),
    photoUrl: optStr(fd, "photoUrl"), sortOrder: str(fd, "sortOrder") || 0, userEmail: optStr(fd, "userEmail"),
  });
  if (!parsed.success) return zodErrors(parsed.error);
  const { userEmail, ...data } = parsed.data;
  let userId: string | null = null;
  if (userEmail) {
    const u = await db.user.findUnique({ where: { email: userEmail.toLowerCase() } });
    if (!u) return { error: "Nincs felhasználó ezzel az e-mail címmel. Az előadónak előbb regisztrálnia kell.", fieldErrors: { userEmail: "Nem található" } };
    userId = u.id;
  }
  const id = str(fd, "id");
  if (id) await db.speaker.update({ where: { id, conferenceId: conference.id }, data: { ...data, userId } });
  else await db.speaker.create({ data: { ...data, userId, conferenceId: conference.id } });
  revalidatePath(`/admin/konferenciak/${conference.id}/eloadok`);
  revalidatePath(`/konferenciak/${conference.slug}`, "layout");
  return { ok: true, message: id ? "Előadó mentve." : "Előadó hozzáadva." };
}

export async function deleteSpeakerAction(fd: FormData) {
  const { conference } = await requireConferenceManager(str(fd, "conferenceId"));
  await db.speaker.delete({ where: { id: str(fd, "id"), conferenceId: conference.id } });
  revalidatePath(`/admin/konferenciak/${conference.id}/eloadok`);
}

// ---------------- Program / előadások ----------------

const talkSchema = z
  .object({
    title: z.string().trim().min(2, "Add meg a címet.").max(300),
    description: z.string().max(20000).nullable(),
    type: z.enum(["TALK", "KEYNOTE", "WORKSHOP", "PANEL", "BREAK", "OTHER"]),
    startsAt: z.string().min(1, "Kötelező."),
    endsAt: z.string().min(1, "Kötelező."),
    room: z.string().max(100).nullable(),
    track: z.string().max(100).nullable(),
  })
  .refine((d) => d.endsAt > d.startsAt, { message: "A befejezés legyen a kezdés után.", path: ["endsAt"] });

export async function saveTalkAction(_: FormState, fd: FormData): Promise<FormState> {
  const { conference } = await requireConferenceManager(str(fd, "conferenceId"));
  const parsed = talkSchema.safeParse({
    title: str(fd, "title"), description: optStr(fd, "description"), type: str(fd, "type") || "TALK",
    startsAt: str(fd, "startsAt"), endsAt: str(fd, "endsAt"), room: optStr(fd, "room"), track: optStr(fd, "track"),
  });
  if (!parsed.success) return zodErrors(parsed.error);
  const speakerIds = fd.getAll("speakerIds").map(String);
  const valid = await db.speaker.findMany({ where: { id: { in: speakerIds }, conferenceId: conference.id }, select: { id: true } });
  const data = { ...parsed.data, startsAt: parseLocalDateTime(parsed.data.startsAt), endsAt: parseLocalDateTime(parsed.data.endsAt) };
  const id = str(fd, "id");
  if (id) {
    await db.$transaction([
      db.talk.update({ where: { id, conferenceId: conference.id }, data }),
      db.talkSpeaker.deleteMany({ where: { talkId: id } }),
      db.talkSpeaker.createMany({ data: valid.map((s) => ({ talkId: id, speakerId: s.id })) }),
    ]);
  } else {
    await db.talk.create({ data: { ...data, conferenceId: conference.id, speakers: { create: valid.map((s) => ({ speakerId: s.id })) } } });
  }
  revalidatePath(`/admin/konferenciak/${conference.id}/program`);
  revalidatePath(`/konferenciak/${conference.slug}`, "layout");
  return { ok: true, message: id ? "Programpont mentve." : "Programpont hozzáadva." };
}

export async function deleteTalkAction(fd: FormData) {
  const { conference } = await requireConferenceManager(str(fd, "conferenceId"));
  await db.talk.delete({ where: { id: str(fd, "id"), conferenceId: conference.id } });
  revalidatePath(`/admin/konferenciak/${conference.id}/program`);
}

// ---------------- Résztvevők ----------------

async function inviteMail(user: { id: string; email: string; name: string }, conf: { title: string; slug: string }) {
  const token = await issueToken(user.id, "INVITE");
  await sendMail({
    to: user.email,
    subject: `Meghívó – ${conf.title}`,
    paragraphs: [`Kedves ${user.name}!`, `A szervezők felvettek a(z) „${conf.title}” konferencia résztvevői közé.`, "Az alábbi gombbal aktiválhatod a fiókodat: beállíthatod a jelszavad, majd eléred a programot, az anyagokat, a résztvevőket és a fórumot. A láthatósági beállításaidat a Fiókom oldalon módosíthatod."],
    action: { label: "Fiók aktiválása", url: appUrl(`/meghivo?token=${token}`) },
  });
}

async function confirmMail(user: { email: string; name: string }, conf: { title: string; slug: string }) {
  await sendMail({
    to: user.email,
    subject: `Jelentkezés rögzítve – ${conf.title}`,
    paragraphs: [`Kedves ${user.name}!`, `A szervezők rögzítették a részvételedet a(z) „${conf.title}” konferencián.`],
    action: { label: "Konferencia oldala", url: appUrl(`/konferenciak/${conf.slug}`) },
  });
}

export async function importParticipantsAction(_: FormState, fd: FormData): Promise<FormState> {
  const { conference } = await requireConferenceManager(str(fd, "conferenceId"));
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Válassz ki egy CSV vagy Excel fájlt." };
  const sendInvites = bool(fd, "sendInvites");
  const { rows, errors } = await parseImportFile(file);
  if (rows.length === 0) return { error: errors.join(" ") || "Nem található importálható sor." };

  let createdUsers = 0, newRegs = 0, already = 0;
  for (const row of rows) {
    let user = await db.user.findUnique({ where: { email: row.email } });
    const isNew = !user;
    if (!user) {
      user = await db.user.create({
        data: { email: row.email, name: row.name, phone: row.phone, whatsapp: row.whatsapp, viber: row.viber, linkedinUrl: row.linkedinUrl, facebookUrl: row.facebookUrl, organization: row.organization, jobTitle: row.jobTitle },
      });
      createdUsers++;
    } else {
      // csak az üres mezőket egészítjük ki, a felhasználó által megadott adatokat nem írjuk felül
      await db.user.update({
        where: { id: user.id },
        data: {
          phone: user.phone ?? row.phone, whatsapp: user.whatsapp ?? row.whatsapp, viber: user.viber ?? row.viber,
          linkedinUrl: user.linkedinUrl ?? row.linkedinUrl, facebookUrl: user.facebookUrl ?? row.facebookUrl,
          organization: user.organization ?? row.organization, jobTitle: user.jobTitle ?? row.jobTitle,
        },
      });
    }
    const { created } = await registerUser({
      conference, userId: user.id, source: "import", skipChecks: true,
      // importált résztvevőnél alapból csak a név látszik; a résztvevő maga dönt a többiről
      visibility: { showInDirectory: true, showEmail: false, showPhone: false, showWhatsapp: false, showViber: false, showLinkedin: false, showFacebook: false },
    });
    if (created) newRegs++; else already++;
    if (sendInvites && created) {
      if (isNew || !user.passwordHash) await inviteMail(user, conference);
      else await confirmMail(user, conference);
    }
  }
  revalidatePath(`/admin/konferenciak/${conference.id}/resztvevok`);
  const parts = [`${rows.length} sor feldolgozva`, `${newRegs} új jelentkezés`, `${createdUsers} új fiók`];
  if (already) parts.push(`${already} már jelentkezett`);
  if (errors.length) parts.push(`${errors.length} hibás sor kihagyva: ${errors.slice(0, 5).join(" ")}${errors.length > 5 ? " …" : ""}`);
  return { ok: true, message: `Import kész: ${parts.join(", ")}`.replace(/\.?$/, ".") };
}

export async function addParticipantAction(_: FormState, fd: FormData): Promise<FormState> {
  const { conference } = await requireConferenceManager(str(fd, "conferenceId"));
  const email = emailSchema.safeParse(str(fd, "email"));
  if (!email.success) return { error: "Érvénytelen e-mail cím.", fieldErrors: { email: "Érvénytelen" } };
  const name = str(fd, "name") || email.data.split("@")[0];
  let user = await db.user.findUnique({ where: { email: email.data } });
  if (!user) user = await db.user.create({ data: { email: email.data, name } });
  const { created } = await registerUser({ conference, userId: user.id, source: "admin", skipChecks: true, visibility: { showInDirectory: true, showEmail: false, showPhone: false, showWhatsapp: false, showViber: false, showLinkedin: false, showFacebook: false } });
  if (!created) return { error: "Már jelentkezett erre a konferenciára." };
  if (bool(fd, "sendInvites")) {
    if (!user.passwordHash) await inviteMail(user, conference);
    else await confirmMail(user, conference);
  }
  revalidatePath(`/admin/konferenciak/${conference.id}/resztvevok`);
  return { ok: true, message: `${user.name} hozzáadva.` };
}

export async function setRegistrationStatusAction(fd: FormData) {
  const { conference } = await requireConferenceManager(str(fd, "conferenceId"));
  const reg = await db.registration.findFirst({ where: { id: str(fd, "registrationId"), conferenceId: conference.id } });
  if (!reg) return;
  if (str(fd, "op") === "cancel") await cancelRegistration(reg.id);
  else await db.registration.update({ where: { id: reg.id }, data: { status: "REGISTERED", cancelledAt: null } });
  revalidatePath(`/admin/konferenciak/${conference.id}/resztvevok`);
}

export async function resendInviteAction(fd: FormData) {
  const { conference } = await requireConferenceManager(str(fd, "conferenceId"));
  const user = await db.user.findUnique({ where: { id: str(fd, "userId") } });
  if (user && !user.passwordHash) await inviteMail(user, conference);
}

// ---------------- Szervezők, felhasználók ----------------

export async function addOrganizerAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const conferenceId = str(fd, "conferenceId");
  const user = await db.user.findUnique({ where: { email: str(fd, "email").toLowerCase() } });
  if (!user) return { error: "Nincs felhasználó ezzel az e-mail címmel. Előbb regisztrálnia kell." };
  await db.conferenceOrganizer.upsert({ where: { conferenceId_userId: { conferenceId, userId: user.id } }, update: {}, create: { conferenceId, userId: user.id } });
  revalidatePath(`/admin/konferenciak/${conferenceId}/szervezok`);
  return { ok: true, message: `${user.name} szervezőként hozzáadva.` };
}

export async function removeOrganizerAction(fd: FormData) {
  await requireAdmin();
  const conferenceId = str(fd, "conferenceId");
  await db.conferenceOrganizer.deleteMany({ where: { conferenceId, userId: str(fd, "userId") } });
  revalidatePath(`/admin/konferenciak/${conferenceId}/szervezok`);
}

export async function setUserRoleAction(fd: FormData) {
  const admin = await requireAdmin();
  const userId = str(fd, "userId");
  if (userId === admin.id) return; // saját admin jog nem vehető el
  await db.user.update({ where: { id: userId }, data: { role: str(fd, "role") === "ADMIN" ? "ADMIN" : "USER" } });
  revalidatePath("/admin/felhasznalok");
}

export async function ensureManagerArea() {
  return requireUser("/admin");
}
