import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth";

export function managedConferenceWhere(user: CurrentUser) {
  return user.role === "ADMIN" ? {} : { organizers: { some: { userId: user.id } } };
}

export async function managedConferences(user: CurrentUser) {
  return db.conference.findMany({
    where: managedConferenceWhere(user),
    orderBy: { startDate: "desc" },
    include: { _count: { select: { registrations: { where: { status: "REGISTERED" } }, talks: true, speakers: true } } },
  });
}
