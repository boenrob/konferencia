import "server-only";
import type { TokenType } from "@prisma/client";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";

const TTL_HOURS: Record<TokenType, number> = {
  VERIFY_EMAIL: 72,
  RESET_PASSWORD: 2,
  INVITE: 24 * 30,
};

export async function issueToken(userId: string, type: TokenType) {
  const token = randomToken();
  await db.userToken.deleteMany({ where: { userId, type, usedAt: null } });
  await db.userToken.create({
    data: {
      userId,
      type,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + TTL_HOURS[type] * 3600 * 1000),
    },
  });
  return token;
}

/** Ellenőrzi a tokent; ha `consume`, fel is használja. */
export async function checkToken(token: string, type: TokenType, consume = false) {
  const record = await db.userToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!record || record.type !== type || record.usedAt || record.expiresAt < new Date()) return null;
  if (consume) await db.userToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
  return record;
}
