import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../config/database';
import { fail, ok, validationMessage } from '../lib/http';
import { notifyAdmins, notifyUsers } from '../services/notification.service';

const bodySchema = z.object({ body: z.string().trim().min(1, 'Write a message').max(10000) }).strict();
const startSchema = z.object({ subject: z.string().trim().min(2).max(200), body: z.string().trim().min(1).max(10000) }).strict();
const adminStartSchema = startSchema.extend({ investorId: z.string().uuid() }).strict();

const participant = { select: { id: true, name: true, email: true } };

type ConversationWithLast = Prisma.ConversationGetPayload<{
  include: { investor: typeof participant; messages: { include: { sender: typeof participant } } };
}>;

function summarize(c: ConversationWithLast, unread: number) {
  const last = c.messages[0];
  return {
    id: c.id,
    subject: c.subject,
    investor: c.investor,
    lastMessageAt: c.lastMessageAt,
    createdAt: c.createdAt,
    unread,
    lastMessage: last ? { content: last.content.slice(0, 200), fromTeam: last.fromTeam, sender: last.sender, createdAt: last.createdAt } : null,
  };
}

/** Unread counts per conversation for one side: investors read team messages and vice versa. */
async function unreadCounts(conversationIds: string[], fromTeam: boolean) {
  if (conversationIds.length === 0) return new Map<string, number>();
  const groups = await prisma.message.groupBy({
    by: ['conversationId'],
    where: { conversationId: { in: conversationIds }, fromTeam, read: false },
    _count: { _all: true },
  });
  return new Map(groups.map(g => [g.conversationId as string, g._count._all]));
}

async function list(where: Prisma.ConversationWhereInput, unreadFromTeam: boolean) {
  const conversations = await prisma.conversation.findMany({
    where,
    include: { investor: participant, messages: { orderBy: { createdAt: 'desc' }, take: 1, include: { sender: participant } } },
    orderBy: { lastMessageAt: 'desc' },
    take: 200,
  });
  const unread = await unreadCounts(conversations.map(c => c.id), unreadFromTeam);
  return conversations.map(c => summarize(c, unread.get(c.id) ?? 0));
}

async function thread(id: string, where: Prisma.ConversationWhereInput, markFromTeam: boolean) {
  const conversation = await prisma.conversation.findFirst({
    where: { id, ...where },
    include: { investor: participant, messages: { orderBy: { createdAt: 'asc' }, include: { sender: participant } } },
  });
  if (!conversation) return null;
  // Opening a thread marks what the other side wrote as read.
  await prisma.message.updateMany({ where: { conversationId: id, fromTeam: markFromTeam, read: false }, data: { read: true } });
  return {
    id: conversation.id,
    subject: conversation.subject,
    investor: conversation.investor,
    createdAt: conversation.createdAt,
    messages: conversation.messages.map(m => ({ id: m.id, content: m.content, fromTeam: m.fromTeam, sender: m.sender, read: m.read, createdAt: m.createdAt })),
  };
}

async function addMessage(conversationId: string, senderId: string, fromTeam: boolean, content: string) {
  return prisma.$transaction(async tx => {
    const now = new Date();
    const message = await tx.message.create({ data: { conversationId, senderId, fromTeam, content }, include: { sender: participant } });
    const conversation = await tx.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: now } });
    if (fromTeam) {
      await notifyUsers(tx, [conversation.investorId], { title: 'New message from TerraVest', message: conversation.subject, link: `/portal/messages?c=${conversation.id}`, emailAction: 'Read and reply', emailOncePerUnreadLink: true });
    } else {
      const investor = await tx.user.findUnique({ where: { id: senderId }, select: { name: true, email: true } });
      await notifyAdmins(tx, { title: `Message from ${investor?.name || investor?.email}`, message: conversation.subject, link: `/portal/admin/messages?c=${conversation.id}`, emailAction: 'Read and reply', emailOncePerUnreadLink: true });
    }
    return { id: message.id, content: message.content, fromTeam: message.fromTeam, sender: message.sender, read: false, createdAt: message.createdAt };
  });
}

// ---------- Investor ----------

export async function investorListConversations(req: Request, res: Response) {
  return ok(res, await list({ investorId: req.user!.userId }, true));
}

export async function investorGetConversation(req: Request, res: Response) {
  const result = await thread(req.params.id, { investorId: req.user!.userId }, true);
  if (!result) return fail(res, 404, 'NOT_FOUND', 'Conversation not found');
  return ok(res, result);
}

export async function investorStartConversation(req: Request, res: Response) {
  const parsed = startSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  const conversation = await prisma.conversation.create({ data: { investorId: req.user!.userId, subject: parsed.data.subject } });
  await addMessage(conversation.id, req.user!.userId, false, parsed.data.body);
  return ok(res, await thread(conversation.id, {}, true), 201);
}

export async function investorReply(req: Request, res: Response) {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  const conversation = await prisma.conversation.findFirst({ where: { id: req.params.id, investorId: req.user!.userId } });
  if (!conversation) return fail(res, 404, 'NOT_FOUND', 'Conversation not found');
  return ok(res, await addMessage(conversation.id, req.user!.userId, false, parsed.data.body), 201);
}

// ---------- Admin ----------

export async function adminListConversations(_req: Request, res: Response) {
  return ok(res, await list({}, false));
}

export async function adminGetConversation(req: Request, res: Response) {
  const result = await thread(req.params.id, {}, false);
  if (!result) return fail(res, 404, 'NOT_FOUND', 'Conversation not found');
  return ok(res, result);
}

export async function adminStartConversation(req: Request, res: Response) {
  const parsed = adminStartSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  const investor = await prisma.user.findUnique({ where: { id: parsed.data.investorId }, select: { id: true, role: true } });
  if (!investor || investor.role !== 'INVESTOR') return fail(res, 404, 'NOT_FOUND', 'Investor not found');
  const conversation = await prisma.conversation.create({ data: { investorId: investor.id, subject: parsed.data.subject } });
  await addMessage(conversation.id, req.user!.userId, true, parsed.data.body);
  return ok(res, await thread(conversation.id, {}, false), 201);
}

export async function adminReply(req: Request, res: Response) {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  const conversation = await prisma.conversation.findUnique({ where: { id: req.params.id } });
  if (!conversation) return fail(res, 404, 'NOT_FOUND', 'Conversation not found');
  return ok(res, await addMessage(conversation.id, req.user!.userId, true, parsed.data.body), 201);
}
