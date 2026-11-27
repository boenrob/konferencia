import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { serveStoredFile } from "@/lib/serve-file";

/**
 * Profilkép: látja a felhasználó maga, az admin, valamint aki vele közös konferencián
 * aktív résztvevő vagy szervező, illetve akivel már üzenetet váltott.
 */
export async function GET(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const viewer = await getCurrentUser();
  if (!viewer) return new Response("Nincs jogosultság.", { status: 403 });
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target?.avatarKey) return new Response("Nem található.", { status: 404 });

  let allowed = viewer.id === target.id || viewer.role === "ADMIN";
  if (!allowed) {
    const shared = await db.conference.count({
      where: {
        OR: [
          // a néző résztvevő, a célszemély résztvevő vagy szervező ugyanott
          {
            registrations: { some: { userId: viewer.id, status: "REGISTERED" } },
            OR: [
              { registrations: { some: { userId: target.id, status: "REGISTERED" } } },
              { organizers: { some: { userId: target.id } } },
            ],
          },
          // a néző szervező, a célszemély résztvevő
          { organizers: { some: { userId: viewer.id } }, registrations: { some: { userId: target.id } } },
          // speciális: már váltottak üzenetet
          { messages: { some: { OR: [{ senderId: viewer.id, recipientId: target.id }, { senderId: target.id, recipientId: viewer.id }] } } },
        ],
      },
    });
    allowed = shared > 0;
  }
  if (!allowed) return new Response("Nincs jogosultság.", { status: 403 });
  void req;
  return serveStoredFile(target.avatarKey, "profilkep", target.avatarMime ?? "image/jpeg", true);
}
