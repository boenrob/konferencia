import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getConferenceAccess } from "@/lib/permissions";
import { serveStoredFile } from "@/lib/serve-file";
import { canEditTalkMaterials } from "@/services/materials";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = await db.material.findUnique({ where: { id }, include: { talk: { include: { conference: true } } } });
  if (!m || !m.storageKey) return new Response("Nem található.", { status: 404 });
  const conf = m.talk.conference;
  if (conf.status === "DRAFT" || m.visibility === "PARTICIPANTS") {
    const access = await getConferenceAccess(conf.id);
    const allowed = access.manager || (m.visibility === "PARTICIPANTS" ? access.participant : conf.status !== "DRAFT") || (await canEditTalkMaterials(await getCurrentUser(), m.talkId));
    if (!allowed) return new Response("Nincs jogosultság.", { status: 403 });
  }
  const inline = new URL(req.url).searchParams.get("inline") === "1";
  return serveStoredFile(m.storageKey, m.fileName ?? "fajl", m.mimeType ?? "application/octet-stream", inline);
}
