import { Request, Response } from 'express';
import prisma from '../config/database';
import { fail, ok } from '../lib/http';

export async function listNotifications(req: Request, res: Response) {
  const items = await prisma.notification.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  return ok(res, items);
}

export async function unreadSummary(req: Request, res: Response) {
  const userId = req.user!.userId;
  const notifications = await prisma.notification.count({ where: { userId, read: false } });
  const messages = req.user!.role === 'ADMIN'
    ? await prisma.message.count({ where: { fromTeam: false, read: false, conversationId: { not: null } } })
    : await prisma.message.count({ where: { fromTeam: true, read: false, conversation: { investorId: userId } } });
  return ok(res, { notifications, messages });
}

export async function markRead(req: Request, res: Response) {
  const { count } = await prisma.notification.updateMany({ where: { id: req.params.id, userId: req.user!.userId }, data: { read: true } });
  if (count === 0) return fail(res, 404, 'NOT_FOUND', 'Notification not found');
  return ok(res, { id: req.params.id, read: true });
}

export async function markAllRead(req: Request, res: Response) {
  const { count } = await prisma.notification.updateMany({ where: { userId: req.user!.userId, read: false }, data: { read: true } });
  return ok(res, { updated: count });
}

export async function deleteNotification(req: Request, res: Response) {
  const { count } = await prisma.notification.deleteMany({ where: { id: req.params.id, userId: req.user!.userId } });
  if (count === 0) return fail(res, 404, 'NOT_FOUND', 'Notification not found');
  return res.status(204).send();
}
