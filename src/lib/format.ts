const TZ = process.env.APP_TIMEZONE || "Europe/Budapest";

export function formatDate(d: Date | string) {
  return new Intl.DateTimeFormat("hu-HU", { year: "numeric", month: "long", day: "numeric", timeZone: TZ }).format(new Date(d));
}
export function formatDateTime(d: Date | string) {
  return new Intl.DateTimeFormat("hu-HU", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(d));
}
export function formatTime(d: Date | string) {
  return new Intl.DateTimeFormat("hu-HU", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(d));
}
export function formatDayHeading(d: Date | string) {
  return new Intl.DateTimeFormat("hu-HU", { weekday: "long", month: "long", day: "numeric", timeZone: TZ }).format(new Date(d));
}
export function dayKey(d: Date | string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date(d));
}
export function formatDateRange(a: Date | string, b: Date | string) {
  const s = formatDate(a), e = formatDate(b);
  return s === e ? s : `${s} – ${e}`;
}
export function formatSize(bytes?: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
/** datetime-local input értéke (helyi idő szerint) */
export function toInputDateTime(d?: Date | null) {
  if (!d) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d);
  return parts.replace(" ", "T");
}
export function toInputDate(d?: Date | null) {
  return d ? dayKey(d) : "";
}
export function slugify(s: string) {
  return s
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
