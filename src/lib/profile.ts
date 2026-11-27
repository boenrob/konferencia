import { z } from "zod";
import { emailSchema, passwordSchema, optStr, str, bool } from "./form";

const optional = z.string().trim().max(200).nullable();

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Add meg a neved.").max(120),
  organization: optional,
  jobTitle: optional,
  phone: optional,
  whatsapp: optional,
  viber: optional,
  bio: z.string().trim().max(2000).nullable(),
});

export const signupSchema = profileSchema.extend({
  email: emailSchema,
  password: passwordSchema,
});

export function profileFromForm(fd: FormData) {
  return {
    name: str(fd, "name"),
    organization: optStr(fd, "organization"),
    jobTitle: optStr(fd, "jobTitle"),
    phone: optStr(fd, "phone"),
    whatsapp: optStr(fd, "whatsapp"),
    viber: optStr(fd, "viber"),
    bio: optStr(fd, "bio"),
  };
}

export function visibilityFromForm(fd: FormData) {
  return {
    showInDirectory: bool(fd, "showInDirectory"),
    showEmail: bool(fd, "showEmail"),
    showPhone: bool(fd, "showPhone"),
    showWhatsapp: bool(fd, "showWhatsapp"),
    showViber: bool(fd, "showViber"),
  };
}

export function safeNext(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}
