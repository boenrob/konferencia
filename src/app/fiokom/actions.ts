"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { passwordSchema, str, zodErrors, type FormState } from "@/lib/form";
import { appUrl, sendMail } from "@/lib/mail";
import { profileFromForm, profileSchema, visibilityFromForm } from "@/lib/profile";
import { cancelRegistration } from "@/services/registration";
import { saveUpload, storage } from "@/lib/storage";
import { sendVerificationEmail } from "@/app/(auth)/actions";

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(profileFromForm(fd));
  if (!parsed.success) return zodErrors(parsed.error);
  await db.user.update({ where: { id: user.id }, data: parsed.data });
  revalidatePath("/", "layout");
  return { ok: true, message: "Adataid elmentve." };
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.passwordHash && !(await verifyPassword(str(fd, "current"), user.passwordHash))) return { error: "A jelenlegi jelszó hibás.", fieldErrors: { current: "Hibás jelszó" } };
  const p = passwordSchema.safeParse(str(fd, "password"));
  if (!p.success) return { error: p.error.issues[0].message, fieldErrors: { password: p.error.issues[0].message } };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(p.data) } });
  return { ok: true, message: "Jelszó módosítva." };
}

export async function resendVerificationAction() {
  const user = await requireUser();
  if (!user.emailVerifiedAt) await sendVerificationEmail(user.id, user.email, user.name);
}

export async function updateVisibilityAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const reg = await db.registration.findUnique({ where: { id: str(fd, "registrationId") } });
  if (!reg || reg.userId !== user.id) return { error: "Nem található." };
  await db.registration.update({ where: { id: reg.id }, data: visibilityFromForm(fd) });
  revalidatePath("/fiokom");
  return { ok: true, message: "Láthatóság elmentve." };
}

export async function cancelRegistrationAction(fd: FormData) {
  const user = await requireUser();
  const reg = await db.registration.findUnique({ where: { id: str(fd, "registrationId") }, include: { conference: true } });
  if (!reg || reg.userId !== user.id || reg.status !== "REGISTERED") return;
  await cancelRegistration(reg.id);
  await sendMail({
    to: user.email,
    subject: `Jelentkezés lemondva – ${reg.conference.title}`,
    paragraphs: [`Kedves ${user.name}!`, `A(z) „${reg.conference.title}” konferenciára szóló jelentkezésedet lemondtuk. Ha meggondolnád magad, a határidőig újra jelentkezhetsz.`],
    action: { label: "Konferencia oldala", url: appUrl(`/konferenciak/${reg.conference.slug}`) },
  });
  revalidatePath("/fiokom");
  revalidatePath(`/konferenciak/${reg.conference.slug}`, "layout");
}

const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export async function uploadAvatarAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const file = fd.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { error: "Válassz ki egy képet." };
  if (!AVATAR_TYPES.includes(file.type)) return { error: "Csak JPG, PNG, WEBP vagy GIF kép tölthető fel." };
  if (file.size > 5 * 1024 * 1024) return { error: "A kép legfeljebb 5 MB lehet." };
  const saved = await saveUpload(file, `avatars/${user.id}`);
  if (user.avatarKey) await storage().delete(user.avatarKey).catch(() => {});
  await db.user.update({ where: { id: user.id }, data: { avatarKey: saved.storageKey, avatarMime: saved.mimeType } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Profilkép frissítve." };
}

export async function removeAvatarAction() {
  const user = await requireUser();
  if (!user.avatarKey) return;
  await storage().delete(user.avatarKey).catch(() => {});
  await db.user.update({ where: { id: user.id }, data: { avatarKey: null, avatarMime: null } });
  revalidatePath("/", "layout");
}
