import { createHash, randomUUID } from 'crypto';
import prisma from '../config/database';
import { signAccessToken, signRefreshToken, verifyRefreshToken as verifyRefreshTokenJwt } from '../utils/jwt';

export interface UserData {
  id: string;
  email: string;
  name: string | null;
  role: 'ADMIN' | 'INVESTOR';
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

// Refresh tokens are long, random-signed JWTs, so a fast deterministic hash is
// enough and lets us look a token up directly. Do not use bcrypt here: it only
// reads the first 72 bytes, which are identical for every JWT issued to a user.
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function generateTokens(userId: string, email: string, role: 'ADMIN' | 'INVESTOR'): Promise<Tokens> {
  const jti = randomUUID();

  const accessToken = signAccessToken({ userId, email, role, jti });
  const refreshToken = signRefreshToken({ userId, email, role, jti });

  const payload = verifyRefreshTokenJwt(refreshToken);
  const expiresAt = payload?.exp ? new Date(payload.exp * 1000) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await prisma.refreshToken.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  await prisma.refreshToken.create({
    data: {
      token: hashToken(refreshToken),
      userId,
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
}

/**
 * Validates a refresh token and deletes it so it cannot be used again.
 * Returns the user only if this call is the one that consumed the token.
 */
export async function consumeRefreshToken(token: string): Promise<UserData | null> {
  const payload = verifyRefreshTokenJwt(token);
  if (!payload) return null;

  const stored = await prisma.refreshToken.findUnique({
    where: { token: hashToken(token) },
    include: { user: true },
  });
  if (!stored || stored.userId !== payload.userId) return null;

  // Conditional delete: if two requests race with the same token, only one wins.
  const { count } = await prisma.refreshToken.deleteMany({ where: { id: stored.id } });
  if (count !== 1) return null;

  if (stored.expiresAt < new Date() || stored.user.status !== 'ACTIVE') return null;

  return {
    id: stored.user.id,
    email: stored.user.email,
    name: stored.user.name,
    role: stored.user.role as 'ADMIN' | 'INVESTOR',
  };
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await prisma.refreshToken.deleteMany({ where: { token: hashToken(token) } });
}

export async function revokeAllUserTokens(userId: string): Promise<void> {
  await prisma.refreshToken.deleteMany({
    where: { userId },
  });
}
