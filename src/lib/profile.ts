import { z } from "zod";
import { emailSchema, passwordSchema, optStr, str, bool } from "./form";

const optional = z.string().trim().max(200).nullable();

/** "linkedin.com/in/valaki" -> "https://linkedin.com/in/valaki"; csak az adott oldal linkje fogadható el */
function socialUrl(hosts: string[], label: string) {
  return z
    .string()
    .trim()
    .max(300)
    .nullable()
    .transform((v, ctx) => {
      if (!v) return null;
      const withProto = /^https?:\/\//i.test(v) ? v : `https://${v}`;
      try {
        const u = new URL(withProto);
        const host = u.hostname.replace(/^(www|m|hu|[a-z]{2})\./, "");
        if (!hosts.includes(host)) throw new Error();
        u.protocol = "https:";
        return u.toString();
      } catch {
        ctx.addIssue({ code: "custom", message: `Adj meg érvényes ${label} profil linket.` });
        return z.NEVER;
      }
    });
}

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Add meg a neved.").max(120),
  organization: optional,
  jobTitle: optional,
  phone: optional,
  whatsapp: optional,
  viber: optional,
  linkedinUrl: socialUrl(["linkedin.com"], "LinkedIn"),
  facebookUrl: socialUrl(["facebook.com", "fb.com"], "Facebook"),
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
    linkedinUrl: optStr(fd, "linkedinUrl"),
    facebookUrl: optStr(fd, "facebookUrl"),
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
    showLinkedin: bool(fd, "showLinkedin"),
    showFacebook: bool(fd, "showFacebook"),
  };
}

export function safeNext(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}
