import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../../src/app';
import prisma from '../../src/config/database';

export const password = 'correct-horse-battery-staple';
export const api = () => request(app);
export { prisma };

export async function resetDatabase() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) throw new Error('Test database has no tables: run `prisma migrate deploy` first (npm run test:db does).');
  await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map(t => `"${t.tablename}"`).join(', ')} CASCADE`);
}

export async function login(email: string) {
  const res = await api().post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`Login failed for ${email}: ${res.status}`);
  return res.body.data as { accessToken: string; refreshToken: string; user: { id: string } };
}

export async function createAdmin(email: string) {
  return prisma.user.create({ data: { email, name: email.split('@')[0], password: await bcrypt.hash(password, 4), role: 'ADMIN', status: 'ACTIVE', emailVerifiedAt: new Date() } });
}

export async function registerApprovedInvestor(email: string, adminToken: string) {
  const reg = await api().post('/api/auth/register').send({ email, password, name: `Investor ${email}` });
  if (reg.status !== 201) throw new Error(`Register failed: ${reg.status}`);
  const verified = await api().post('/api/auth/verify-email').send({ token: await linkToken(email, 'verify-email') });
  if (verified.status !== 200) throw new Error(`Verify failed: ${verified.status}`);
  const user = await prisma.user.findUniqueOrThrow({ where: { email }, include: { investors: true } });
  const review = await api()
    .post(`/api/admin/users/${user.id}/eligibility-review`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ decision: 'APPROVED', evidenceReference: 'KYC-FILE-0001', note: '', attested: true });
  if (review.status !== 200) throw new Error(`Approval failed: ${review.status}`);
  return { userId: user.id, investorId: user.investors[0].id };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Emails queued for an address, newest first. */
export function outboxFor(to: string) {
  return prisma.emailOutbox.findMany({ where: { to }, orderBy: { createdAt: 'desc' } });
}

/** Pulls the one-time token out of the newest emailed link to /portal/<page>. */
export async function linkToken(to: string, page: 'verify-email' | 'reset-password') {
  const pattern = new RegExp(`/portal/${page}\\?token=([A-Za-z0-9_-]+)`);
  for (const email of await outboxFor(to)) {
    const match = email.text.match(pattern);
    if (match) return match[1];
  }
  throw new Error(`No ${page} link emailed to ${to}`);
}
