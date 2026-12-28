/**
 * Creates an administrator account.
 *   Development: npm run admin:create
 *   Production container: node dist/scripts/create-admin.js
 * Reads ADMIN_EMAIL, ADMIN_PASSWORD (16+ characters) and, optionally, ADMIN_NAME.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || 'Administrator';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 16 || !process.env.DATABASE_URL) {
    throw new Error('Set DATABASE_URL, valid ADMIN_EMAIL, and ADMIN_PASSWORD with at least 16 characters.');
  }
  const prisma = new PrismaClient();
  try {
    if (await prisma.user.findUnique({ where: { email } })) throw new Error('This email already has an account.');
    await prisma.user.create({ data: { email, name, password: await bcrypt.hash(password, 12), role: 'ADMIN', status: 'ACTIVE', emailVerifiedAt: new Date() } });
    console.log(`Admin created: ${email}`);
  } finally { await prisma.$disconnect(); }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
