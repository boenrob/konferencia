import { z } from "zod";

export type FormState = { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> } | undefined;

export function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}
export function optStr(fd: FormData, key: string) {
  const v = str(fd, key);
  return v === "" ? null : v;
}
export function bool(fd: FormData, key: string) {
  const v = fd.get(key);
  return v === "on" || v === "true" || v === "1";
}

export function zodErrors(err: z.ZodError): FormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of err.issues) {
    const k = issue.path.join(".");
    if (!fieldErrors[k]) fieldErrors[k] = issue.message;
  }
  return { error: "Kérjük, javítsd a jelölt mezőket.", fieldErrors };
}

export const passwordSchema = z.string().min(8, "Legalább 8 karakter.");
export const emailSchema = z.string().trim().toLowerCase().email("Érvénytelen e-mail cím.");
