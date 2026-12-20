import { NotificationType, Prisma } from '@prisma/client';
import prisma from '../config/database';
import { queueEmail } from './email.service';

type Client = Prisma.TransactionClient | typeof prisma;

export interface NotificationInput {
  type?: NotificationType;
  title: string;
  message: string;
  /** In-app path the notification opens, e.g. /portal/capital-calls */
  link?: string;
  /** Also email it to recipients who have email notifications on. Default true. */
  email?: boolean;
  /** Label for the email's button. Default "Open in the portal". */
  emailAction?: string;
  /** Skip the email for anyone who still has an unread notification with the same link (busy message threads). */
  emailOncePerUnreadLink?: boolean;
}

/**
 * The single place that tells people something happened. Every event in the
 * operating flow goes through here: it writes the in-app notification and queues
 * the email. Pass the transaction client so neither exists unless the change commits.
 */
export async function notifyUsers(client: Client, userIds: string[], input: NotificationInput) {
  const unique = [...new Set(userIds.filter(Boolean))];
  if (unique.length === 0) return;

  let alreadyNudged = new Set<string>();
  if (input.emailOncePerUnreadLink && input.link) {
    const unread = await client.notification.findMany({
      where: { userId: { in: unique }, link: input.link, read: false },
      select: { userId: true },
    });
    alreadyNudged = new Set(unread.map(n => n.userId));
  }

  await client.notification.createMany({
    data: unique.map(userId => ({
      userId,
      type: input.type ?? 'INFO',
      title: input.title,
      message: input.message,
      link: input.link ?? null,
    })),
  });

  if (input.email === false) return;
  const recipients = await client.user.findMany({
    where: { id: { in: unique.filter(id => !alreadyNudged.has(id)) }, emailNotifications: true, status: { not: 'INACTIVE' } },
    select: { email: true },
  });
  for (const recipient of recipients) {
    await queueEmail(client, recipient.email, {
      subject: input.title,
      paragraphs: [input.message],
      action: { label: input.emailAction ?? 'Open in the portal', path: input.link ?? '/portal' },
      reason: 'You are receiving this because you have a TerraVest portal account. You can turn off email notifications in your account settings.',
    });
  }
}

export async function notifyAdmins(client: Client, input: NotificationInput, exceptUserId?: string) {
  const admins = await client.user.findMany({ where: { role: 'ADMIN', status: 'ACTIVE' }, select: { id: true } });
  await notifyUsers(client, admins.map(a => a.id).filter(id => id !== exceptUserId), input);
}

/** Active investors whose eligibility is approved: the people who may act on an offering. */
export async function notifyApprovedInvestors(client: Client, input: NotificationInput) {
  const investors = await client.user.findMany({
    where: { role: 'INVESTOR', status: 'ACTIVE', investors: { some: { eligibilityStatus: 'APPROVED' } } },
    select: { id: true },
  });
  await notifyUsers(client, investors.map(i => i.id), input);
}

/** Maps an Investor row id to its User id. */
export async function investorUserId(client: Client, investorId: string) {
  const investor = await client.investor.findUnique({ where: { id: investorId }, select: { userId: true } });
  return investor?.userId ?? null;
}

export const money = (value: Prisma.Decimal | number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value));
