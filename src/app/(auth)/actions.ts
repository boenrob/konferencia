"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { checkToken, issueToken } from "@/lib/tokens";
import { appUrl, sendMail } from "@/lib/mail";
import { emailSchema, passwordSchema, str, zodErrors, type FormState } from "@/lib/form";
import { profileFromForm, safeNext, signupSchema } from "@/lib/profile";

export async function sendVerificationEmail(userId: string, email: string, name: string) {
  const token = await issueToken(userId, "VERIFY_EMAIL");
  await sendMail({
    to: email,
    subject: "Erősítsd meg az e-mail címed",
    paragraphs: [`Kedves ${name}!`, "Köszönjük a regisztrációt. Kérjük, erősítsd meg az e-mail címedet az alábbi gombbal."],
    action: { label: "E-mail cím megerősítése", url: appUrl(`/megerosites?token=${token}`) },
  });
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Hibás e-mail cím vagy jelszó." };
  }
  await createSession(user.id);
  redirect(safeNext(str(fd, "next")) ?? "/fiokom");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

/** Önálló regisztráció (konferencia nélkül). */
export async function signupAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse({ ...profileFromForm(fd), email: str(fd, "email"), password: str(fd, "password") });
  if (!parsed.success) return zodErrors(parsed.error);
  if (!fd.get("acceptTerms")) return { error: "Az adatkezelési tájékoztató elfogadása kötelező.", fieldErrors: { acceptTerms: "Kötelező" } };
  const { email, password, ...profile } = parsed.data;
  const existing = await db.user.findUnique({ where: { email } });
  if (existing?.passwordHash) return { error: "Ezzel az e-mail címmel már van fiók. Jelentkezz be, vagy kérj új jelszót.", fieldErrors: { email: "Foglalt e-mail cím" } };
  const passwordHash = await hashPassword(password);
  const user = existing
    ? await db.user.update({ where: { id: existing.id }, data: { ...profile, passwordHash } })
    : await db.user.create({ data: { ...profile, email, passwordHash } });
  await sendVerificationEmail(user.id, user.email, user.name);
  await createSession(user.id);
  redirect(safeNext(str(fd, "next")) ?? "/fiokom?udv=1");
}

export async function requestPasswordResetAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(str(fd, "email"));
  if (!parsed.success) return { error: "Érvénytelen e-mail cím." };
  const user = await db.user.findUnique({ where: { email: parsed.data } });
  if (user) {
    const token = await issueToken(user.id, "RESET_PASSWORD");
    await sendMail({
      to: user.email,
      subject: "Jelszó visszaállítása",
      paragraphs: [`Kedves ${user.name}!`, "Jelszó-visszaállítást kértél. A link 2 óráig érvényes. Ha nem te kérted, hagyd figyelmen kívül ezt a levelet."],
      action: { label: "Új jelszó megadása", url: appUrl(`/jelszo-visszaallitas?token=${token}`) },
    });
  }
  return { ok: true, message: "Ha a cím szerepel a rendszerben, elküldtük a visszaállító linket." };
}

const newPasswordSchema = z
  .object({ password: passwordSchema, password2: z.string() })
  .refine((d) => d.password === d.password2, { message: "A két jelszó nem egyezik.", path: ["password2"] });

async function setPasswordWithToken(fd: FormData, type: "RESET_PASSWORD" | "INVITE"): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({ password: str(fd, "password"), password2: str(fd, "password2") });
  if (!parsed.success) return zodErrors(parsed.error);
  const record = await checkToken(str(fd, "token"), type, true);
  if (!record) return { error: "A link érvénytelen vagy lejárt. Kérj újat." };
  const user = await db.user.update({
    where: { id: record.userId },
    data: { passwordHash: await hashPassword(parsed.data.password), emailVerifiedAt: new Date() },
  });
  await db.authSession.deleteMany({ where: { userId: user.id } });
  await createSession(user.id);
  redirect("/fiokom");
}

export async function resetPasswordAction(_: FormState, fd: FormData) {
  return setPasswordWithToken(fd, "RESET_PASSWORD");
}

export async function acceptInviteAction(_: FormState, fd: FormData) {
  return setPasswordWithToken(fd, "INVITE");
}
