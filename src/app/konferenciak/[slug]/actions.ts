"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createSession, getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { appUrl, sendMail } from "@/lib/mail";
import { formatDateRange } from "@/lib/format";
import { str, optStr, zodErrors, type FormState } from "@/lib/form";
import { profileFromForm, profileSchema, signupSchema, visibilityFromForm } from "@/lib/profile";
import { registerUser } from "@/services/registration";
import { sendVerificationEmail } from "@/app/(auth)/actions";
import { googleMapsNavUrl, hasPlace, wazeNavUrl } from "@/lib/maps";

async function confirmationMail(email: string, name: string, conf: { title: string; slug: string; startDate: Date; endDate: Date; location: string | null; venue: string | null; address: string | null; latitude: number | null; longitude: number | null }) {
  await sendMail({
    to: email,
    subject: `Jelentkezés visszaigazolása – ${conf.title}`,
    paragraphs: [
      `Kedves ${name}!`,
      `Jelentkezésedet a(z) „${conf.title}” konferenciára rögzítettük.`,
      `Időpont: ${formatDateRange(conf.startDate, conf.endDate)}${conf.location ? `, helyszín: ${conf.location}` : ""}.`,
      ...(hasPlace(conf) ? [`Útvonaltervezés – Google Maps: ${googleMapsNavUrl(conf)} · Waze: ${wazeNavUrl(conf)}`] : []),
      "A résztvevői felületen eléred a programot, az előadások anyagait, a résztvevőket és a fórumot. A jelentkezést a Fiókom oldalon bármikor lemondhatod.",
    ],
    action: { label: "Résztvevői felület", url: appUrl(`/konferenciak/${conf.slug}`) },
  });
}

/**
 * Jelentkezés egybekötve regisztrációval:
 * - bejelentkezett felhasználó: csak a láthatóság + megjegyzés
 * - új felhasználó: fiók létrehozása + jelentkezés egy lépésben
 * - meglévő fiók, nincs belépve: jelszóval azonosítás + jelentkezés
 */
export async function applyAction(_: FormState, fd: FormData): Promise<FormState> {
  const conference = await db.conference.findUnique({ where: { id: str(fd, "conferenceId") } });
  if (!conference) return { error: "A konferencia nem található." };
  let user = await getCurrentUser();
  const mode = str(fd, "mode");

  if (!user) {
    if (mode === "login") {
      const email = str(fd, "email").toLowerCase();
      const u = await db.user.findUnique({ where: { email } });
      if (!u?.passwordHash || !(await verifyPassword(str(fd, "password"), u.passwordHash))) return { error: "Hibás e-mail cím vagy jelszó." };
      user = u;
    } else {
      if (!fd.get("acceptTerms")) return { error: "Az adatkezelési tájékoztató elfogadása kötelező." };
      const parsed = signupSchema.safeParse({ ...profileFromForm(fd), email: str(fd, "email"), password: str(fd, "password") });
      if (!parsed.success) return zodErrors(parsed.error);
      const { email, password, ...profile } = parsed.data;
      const existing = await db.user.findUnique({ where: { email } });
      if (existing) {
        return {
          error: existing.passwordHash
            ? "Ezzel az e-mail címmel már van fiókod. Válaszd a „Van már fiókom” lehetőséget."
            : "Ezt az e-mail címet a szervezők már felvették. A meghívó levélben lévő linkkel (vagy elfelejtett jelszóval) aktiváld a fiókod.",
          fieldErrors: { email: "Foglalt e-mail cím" },
        };
      }
      user = await db.user.create({ data: { ...profile, email, passwordHash: await hashPassword(password) } });
      await sendVerificationEmail(user.id, user.email, user.name);
    }
  } else if (fd.has("name")) {
    // bejelentkezve: az elérhetőségek frissíthetők a jelentkezésnél
    const parsed = profileSchema.safeParse({ ...profileFromForm(fd), bio: user.bio });
    if (!parsed.success) return zodErrors(parsed.error);
    user = await db.user.update({ where: { id: user.id }, data: parsed.data });
  }

  try {
    const { created } = await registerUser({ conference, userId: user.id, visibility: visibilityFromForm(fd), note: optStr(fd, "note") });
    if (created) await confirmationMail(user.email, user.name, conference);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await createSession(user.id);
  revalidatePath(`/konferenciak/${conference.slug}`, "layout");
  redirect(`/konferenciak/${conference.slug}?jelentkezve=1`);
}
