import Papa from "papaparse";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isConferenceManager } from "@/lib/permissions";
import { registrationStatusLabel } from "@/lib/labels";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!(await isConferenceManager(user, id))) return new Response("Nincs jogosultság.", { status: 403 });
  const conf = await db.conference.findUnique({ where: { id } });
  if (!conf) return new Response("Nem található.", { status: 404 });
  const regs = await db.registration.findMany({ where: { conferenceId: id }, include: { user: true }, orderBy: { user: { name: "asc" } } });
  const csv = Papa.unparse(
    regs.map((r) => ({
      Név: r.user.name, Email: r.user.email, Telefon: r.user.phone ?? "", WhatsApp: r.user.whatsapp ?? "", Viber: r.user.viber ?? "", LinkedIn: r.user.linkedinUrl ?? "", Facebook: r.user.facebookUrl ?? "",
      Szervezet: r.user.organization ?? "", Beosztás: r.user.jobTitle ?? "", Állapot: registrationStatusLabel[r.status],
      Forrás: r.source, Megjegyzés: r.note ?? "", Jelentkezett: r.createdAt.toISOString(),
    })),
    { delimiter: ";" },
  );
  return new Response("﻿" + csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="resztvevok-${conf.slug}.csv"` },
  });
}
