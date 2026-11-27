/** Profilkép URL-je (vagy null, ha nincs feltöltve). A `v` paraméter a böngésző-gyorsítótár frissítéséhez kell. */
export function avatarUrl(u: { id: string; avatarKey?: string | null }) {
  if (!u.avatarKey) return null;
  const v = u.avatarKey.split("/").pop()?.slice(0, 8) ?? "";
  return `/api/files/avatar/${u.id}?v=${v}`;
}
