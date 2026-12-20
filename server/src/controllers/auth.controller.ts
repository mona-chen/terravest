import { Request, Response } from 'express';
import prisma from '../config/database';
import { notifyAdmins } from '../services/notification.service';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { generateTokens, revokeRefreshToken, consumeRefreshToken } from '../services/token.service';
import { verifyPassword } from '../utils/password';
import { Prisma } from '@prisma/client';
import { queueEmail } from '../services/email.service';
import { consumeUserToken, issueUserToken, recentlyIssuedCount, MAX_LINKS_PER_HOUR, TOKEN_LIFETIME_MINUTES } from '../services/userToken.service';
import { recordAudit } from '../lib/audit';


const REGISTRATION_RECEIVED =
  'Registration received. Check your email to confirm your address; TerraVest will then review your account before access is enabled.';

export async function register(req: Request, res: Response) {
  const { password, name, phone, company } = req.body;
  const email = String(req.body.email).trim().toLowerCase();

  const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });

  // Same answer whether or not the address is taken, so the form cannot be used to
  // find out who has an account. The owner of the address is told instead.
  if (existingUser) {
    await queueEmail(prisma, email, {
      subject: 'Someone tried to register with your email',
      paragraphs: [
        'Somebody tried to create a TerraVest account with this email address, which already has an account.',
        'If it was you, sign in instead, or reset your password if you have forgotten it. If it was not you, you can ignore this email: nothing has changed.',
      ],
      action: { label: 'Reset password', path: '/portal/forgot-password' },
    });
    return res.status(201).json({ success: true, data: { message: REGISTRATION_RECEIVED } });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.$transaction(async tx => {
    const user = await tx.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: 'INVESTOR',
        status: 'PENDING',
        investors: { create: { email, phone, company } },
      },
      select: { id: true },
    });
    await sendVerificationEmail(tx, user.id, email, name);
  });

  return res.status(201).json({ success: true, data: { message: REGISTRATION_RECEIVED } });
}

async function sendVerificationEmail(client: Prisma.TransactionClient | typeof prisma, userId: string, email: string, name?: string | null) {
  const token = await issueUserToken(client, userId, 'EMAIL_VERIFICATION');
  await queueEmail(client, email, {
    subject: 'Confirm your email address',
    heading: name ? `Welcome, ${name}` : 'Welcome to TerraVest',
    paragraphs: [
      'Thanks for registering for the TerraVest investor portal. Please confirm this is your email address.',
      'Once confirmed, our team reviews your eligibility. We will email you as soon as your account is approved.',
    ],
    action: { label: 'Confirm email address', path: `/portal/verify-email?token=${token}` },
    footnote: `This link works once and expires in ${TOKEN_LIFETIME_MINUTES.EMAIL_VERIFICATION / 60} hours. If you did not register, ignore this email.`,
    reason: 'You are receiving this because this address was used to register for the TerraVest investor portal.',
  });
}

export async function verifyEmail(req: Request, res: Response) {
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  const outcome = await prisma.$transaction(async tx => {
    const userId = await consumeUserToken(tx, token, 'EMAIL_VERIFICATION');
    if (!userId) return null;
    const user = await tx.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: new Date() },
      select: { id: true, email: true, name: true, status: true, role: true },
    });
    if (user.role === 'INVESTOR' && user.status === 'PENDING') {
      await notifyAdmins(tx, {
        title: 'New investor registration',
        message: `${user.name || user.email} (${user.email}) confirmed their email and is waiting for an eligibility review.`,
        link: '/portal/admin/users',
        emailAction: 'Review registration',
      });
    }
    return user;
  });

  if (!outcome) {
    return res.status(400).json({ success: false, error: { code: 'INVALID_TOKEN', message: 'This confirmation link is invalid or has expired. Request a new one below.' } });
  }
  return res.status(200).json({
    success: true,
    data: {
      message: outcome.status === 'ACTIVE'
        ? 'Email confirmed. You can sign in.'
        : 'Email confirmed. TerraVest will review your account and email you when it is approved.',
    },
  });
}

const GENERIC_EMAIL_SENT = 'If that address has an account, we have sent it an email.';

export async function resendVerification(req: Request, res: Response) {
  const email = String(req.body.email).trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, emailVerifiedAt: true, status: true } });
  if (user && !user.emailVerifiedAt && user.status !== 'INACTIVE'
    && await recentlyIssuedCount(prisma, user.id, 'EMAIL_VERIFICATION') < MAX_LINKS_PER_HOUR) {
    await prisma.$transaction(tx => sendVerificationEmail(tx, user.id, email, user.name));
  }
  return res.status(200).json({ success: true, data: { message: GENERIC_EMAIL_SENT } });
}

export async function forgotPassword(req: Request, res: Response) {
  const email = String(req.body.email).trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, status: true } });
  if (user && user.status !== 'INACTIVE'
    && await recentlyIssuedCount(prisma, user.id, 'PASSWORD_RESET') < MAX_LINKS_PER_HOUR) {
    await prisma.$transaction(async tx => {
      const token = await issueUserToken(tx, user.id, 'PASSWORD_RESET');
      await queueEmail(tx, email, {
        subject: 'Reset your TerraVest password',
        paragraphs: [
          'We received a request to reset the password for your TerraVest portal account.',
          'Choose a new password with the button below. Resetting signs you out on every device.',
        ],
        action: { label: 'Choose a new password', path: `/portal/reset-password?token=${token}` },
        footnote: `This link works once and expires in ${TOKEN_LIFETIME_MINUTES.PASSWORD_RESET} minutes. If you did not ask for this, ignore this email: your password has not changed.`,
      });
    });
  }
  return res.status(200).json({ success: true, data: { message: GENERIC_EMAIL_SENT } });
}

export async function resetPassword(req: Request, res: Response) {
  const { token, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await prisma.$transaction(async tx => {
    const userId = await consumeUserToken(tx, token, 'PASSWORD_RESET');
    if (!userId) return null;
    const current = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { emailVerifiedAt: true } });
    const updated = await tx.user.update({
      where: { id: userId },
      // Following the emailed link proves the address belongs to them.
      data: { password: hashedPassword, emailVerifiedAt: current.emailVerifiedAt ?? new Date() },
      select: { id: true, email: true },
    });
    await tx.refreshToken.deleteMany({ where: { userId } });
    await tx.userToken.updateMany({ where: { userId, purpose: 'PASSWORD_RESET', usedAt: null }, data: { usedAt: new Date() } });
    await recordAudit(tx, { actorId: userId, action: 'auth.password_reset', entityType: 'User', entityId: userId });
    await queueEmail(tx, updated.email, passwordChangedEmail());
    return updated;
  });

  if (!user) {
    return res.status(400).json({ success: false, error: { code: 'INVALID_TOKEN', message: 'This reset link is invalid or has expired. Request a new one.' } });
  }
  return res.status(200).json({ success: true, data: { message: 'Password updated. Sign in with your new password.' } });
}

function passwordChangedEmail() {
  return {
    subject: 'Your TerraVest password was changed',
    paragraphs: [
      'The password for your TerraVest portal account was just changed, and every other session was signed out.',
      'If you made this change, there is nothing else to do. If you did not, reset your password now and message the TerraVest team.',
    ],
    action: { label: 'Reset password', path: '/portal/forgot-password' },
  };
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: {
      investors: true,
    },
  });

  if (!user) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid email or password',
      },
    });
  }

  const isValidPassword = await verifyPassword(password, user.password);

  if (!isValidPassword) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid email or password',
      },
    });
  }

  if (user.status !== 'ACTIVE') {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Account is inactive' } });
  }

  const investor = user.investors[0];
  if (investor) {
    await prisma.investor.update({
      where: { id: investor.id },
      data: { lastLoginAt: new Date() },
    });
  }

  const tokens = await generateTokens(user.id, user.email, user.role as 'ADMIN' | 'INVESTOR');

  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
        emailNotifications: user.emailNotifications,
        investor: investor ?? null,
      },
      ...tokens,
    },
  });
}

export async function getMe(req: Request, res: Response) {
  const userId = req.user?.userId;

  if (!userId) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Not authenticated',
      },
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      investors: true,
    },
  });

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  if (user.status !== 'ACTIVE') {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Account is inactive' } });
  }

  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
        emailNotifications: user.emailNotifications,
        investor: user.investors[0] ?? null,
      },
    },
  });
}

export async function refresh(req: Request, res: Response) {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Refresh token required',
      },
    });
  }

  const user = await consumeRefreshToken(refreshToken);

  if (!user) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired refresh token',
      },
    });
  }

  const tokens = await generateTokens(user.id, user.email, user.role);

  return res.status(200).json({
    success: true,
    data: tokens,
  });
}

export async function logout(req: Request, res: Response) {
  const { refreshToken } = req.body;

  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }

  return res.status(200).json({
    success: true,
    data: {
      message: 'Logged out successfully',
    },
  });
}

export async function changePassword(req: Request, res: Response) {
  const userId = req.user?.userId;
  const { currentPassword, newPassword } = req.body;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'User not found' },
    });
  }

  const isValid = await verifyPassword(currentPassword, user.password);

  if (!isValid) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Current password is incorrect' },
    });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // End every session, then start a new one for the device that made the change.
  await prisma.$transaction(async tx => {
    await tx.user.update({ where: { id: user.id }, data: { password: hashedPassword } });
    await tx.refreshToken.deleteMany({ where: { userId: user.id } });
    await recordAudit(tx, { actorId: user.id, action: 'auth.password_change', entityType: 'User', entityId: user.id });
    await queueEmail(tx, user.email, passwordChangedEmail());
  });
  const tokens = await generateTokens(user.id, user.email, user.role as 'ADMIN' | 'INVESTOR');

  return res.status(200).json({
    success: true,
    data: { message: 'Password changed successfully', ...tokens },
  });
}

const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  company: z.string().trim().max(160).optional(),
  emailNotifications: z.boolean().optional(),
}).strict();

/** Profile and preferences for the signed-in user, admin or investor. */
export async function updateMe(req: Request, res: Response) {
  const parsed = updateMeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message ?? 'Invalid profile details' } });
  }
  const { name, phone, company, emailNotifications } = parsed.data;
  const userId = req.user!.userId;

  const user = await prisma.$transaction(async tx => {
    await tx.user.update({ where: { id: userId }, data: { name, emailNotifications } });
    if (phone !== undefined || company !== undefined) {
      await tx.investor.updateMany({ where: { userId }, data: { phone, company } });
    }
    return tx.user.findUniqueOrThrow({ where: { id: userId }, include: { investors: true } });
  });

  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
        emailNotifications: user.emailNotifications,
        investor: user.investors[0] ?? null,
      },
    },
  });
}
