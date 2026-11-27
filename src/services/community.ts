import "server-only";
import { db } from "@/lib/db";
import { isConferenceManager } from "@/lib/permissions";

export async function isMember(userId: string, conferenceId: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return false;
  if (await isConferenceManager(user, conferenceId)) return true;
  const reg = await db.registration.findUnique({ where: { conferenceId_userId: { conferenceId, userId } } });
  return reg?.status === "REGISTERED";
}

/** Küldhet-e üzenetet `from` a `to` felhasználónak az adott konferencián belül. */
export async function canMessage(fromId: string, toId: string, conferenceId: string, fromIsManager: boolean) {
  if (fromId === toId) return false;
  if (!(await isMember(toId, conferenceId))) return false;
  if (fromIsManager) return true;
  const [toReg, toUser, prior] = await Promise.all([
    db.registration.findUnique({ where: { conferenceId_userId: { conferenceId, userId: toId } } }),
    db.user.findUnique({ where: { id: toId } }),
    db.message.findFirst({ where: { conferenceId, senderId: toId, recipientId: fromId } }),
  ]);
  if (prior) return true;
  if (toReg?.status === "REGISTERED" && toReg.showInDirectory) return true;
  return !!toUser && (await isConferenceManager(toUser, conferenceId));
}

export async function conversations(conferenceId: string, userId: string) {
  const msgs = await db.message.findMany({
    where: { conferenceId, OR: [{ senderId: userId }, { recipientId: userId }] },
    orderBy: { createdAt: "desc" },
    include: { sender: { select: { id: true, name: true, avatarKey: true } }, recipient: { select: { id: true, name: true, avatarKey: true } } },
    take: 1000,
  });
  const map = new Map<string, { other: { id: string; name: string; avatarKey: string | null }; last: (typeof msgs)[number]; unread: number }>();
  for (const m of msgs) {
    const other = m.senderId === userId ? m.recipient : m.sender;
    const entry = map.get(other.id) ?? { other, last: m, unread: 0 };
    if (m.recipientId === userId && !m.readAt) entry.unread++;
    map.set(other.id, entry);
  }
  return [...map.values()];
}
