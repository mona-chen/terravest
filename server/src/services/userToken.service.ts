import { randomBytes } from 'crypto';
import { Prisma, TokenPurpose } from '@prisma/client';
import prisma from '../config/database';
import { hashToken } from './token.service';

type Client = Prisma.TransactionClient | typeof prisma;

export const TOKEN_LIFETIME_MINUTES: Record<TokenPurpose, number> = {
  EMAIL_VERIFICATION: 48 * 60,
  PASSWORD_RESET: 60,
};

/** Creates a one-time token and voids any earlier unused one for the same purpose. Returns the raw token for the email link. */
export async function issueUserToken(client: Client, userId: string, purpose: TokenPurpose) {
  const token = randomBytes(32).toString('base64url');
  await client.userToken.updateMany({ where: { userId, purpose, usedAt: null }, data: { usedAt: new Date() } });
  await client.userToken.create({
    data: {
      userId,
      purpose,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + TOKEN_LIFETIME_MINUTES[purpose] * 60_000),
    },
  });
  return token;
}

/** Uses a token once. Returns its user id, or null if it is unknown, used, expired or for another purpose. */
export async function consumeUserToken(client: Client, token: string, purpose: TokenPurpose) {
  if (!token || token.length > 200) return null;
  const tokenHash = hashToken(token);
  const row = await client.userToken.findUnique({ where: { tokenHash }, select: { userId: true, purpose: true } });
  if (!row || row.purpose !== purpose) return null;
  const claimed = await client.userToken.updateMany({
    where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  return claimed.count === 1 ? row.userId : null;
}

/** Caps how many links one address can be sent per hour, whatever IPs the requests come from. */
export async function recentlyIssuedCount(client: Client, userId: string, purpose: TokenPurpose) {
  return client.userToken.count({ where: { userId, purpose, createdAt: { gt: new Date(Date.now() - 60 * 60_000) } } });
}

export const MAX_LINKS_PER_HOUR = 3;
