import { Request, Response } from 'express';
import { Prisma, CapitalCall } from '@prisma/client';
import prisma from '../config/database';
import { recordAudit } from '../lib/audit';
import { money, notifyUsers } from '../services/notification.service';
import { z } from 'zod';

const createSchema = z.object({
  investorId: z.string().uuid(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).default(''),
  amount: z.number().finite().positive().max(1_000_000_000),
  dueDate: z.string().datetime(),
});
const confirmSchema = z.object({ paymentReference: z.string().trim().min(3).max(120) });

function mapCall(call: CapitalCall) { return { ...call, amount: Number(call.amount) }; }

export async function getAdminCapitalCalls(_req: Request, res: Response) {
  const calls = await prisma.capitalCall.findMany({
    include: { investor: { select: { email: true, user: { select: { name: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
  return res.status(200).json({ success: true, data: calls.map(mapCall) });
}

export async function createCapitalCall(req: Request, res: Response) {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success || (parsed.data && new Date(parsed.data.dueDate) <= new Date())) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Valid investor, amount, title and future due date are required' } });
  }
  if (Math.abs(parsed.data.amount * 100 - Math.round(parsed.data.amount * 100)) > 0.000001) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Use at most two decimal places' } });
  }
  const investor = await prisma.investor.findUnique({ where: { id: parsed.data.investorId }, select: { id: true, userId: true, eligibilityStatus: true, user: { select: { status: true } } } });
  if (!investor) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Investor not found' } });
  if (investor.eligibilityStatus !== 'APPROVED' || investor.user.status !== 'ACTIVE') {
    return res.status(409).json({ success: false, error: { code: 'ELIGIBILITY_REQUIRED', message: 'Investor eligibility must be approved and the account active' } });
  }
  const call = await prisma.$transaction(async tx => {
    const created = await tx.capitalCall.create({
      data: {
        investorId: investor.id,
        title: parsed.data.title,
        description: parsed.data.description,
        amount: new Prisma.Decimal(parsed.data.amount),
        dueDate: new Date(parsed.data.dueDate),
      },
    });
    await recordAudit(tx, { actorId: req.user!.userId, action: 'capital_call.create', entityType: 'CapitalCall', entityId: created.id, details: { amount: parsed.data.amount, dueDate: parsed.data.dueDate } });
    await notifyUsers(tx, [investor.userId], {
      type: 'WARNING',
      title: 'New capital call',
      message: `${created.title}: ${money(created.amount)} due ${created.dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.`,
      link: '/portal/capital-calls',
    });
    return created;
  });
  return res.status(201).json({ success: true, data: mapCall(call) });
}

export async function confirmCapitalCallPayment(req: Request, res: Response) {
  const parsed = confirmSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Verified payment reference is required' } });
  const configuration = await prisma.paymentConfiguration.findFirst({ where: { status: 'PUBLISHED' }, select: { paymentApproverId: true } });
  if (!configuration || configuration.paymentApproverId !== req.user!.userId) {
    return res.status(403).json({ success: false, error: { code: 'PAYMENT_APPROVER_REQUIRED', message: 'Only the designated payment approver may confirm cleared funds' } });
  }
  let updated;
  try {
    updated = await prisma.$transaction(async tx => {
      const result = await tx.capitalCall.updateMany({
        where: { id: req.params.id, status: 'PENDING' },
        data: { status: 'PAID', paidAt: new Date(), paymentReference: parsed.data.paymentReference, verifiedById: req.user!.userId },
      });
      if (result.count === 1) {
        const paid = await tx.capitalCall.findUniqueOrThrow({ where: { id: req.params.id }, include: { investor: { select: { userId: true } } } });
        await recordAudit(tx, { actorId: req.user!.userId, action: 'capital_call.paid', entityType: 'CapitalCall', entityId: paid.id, details: { paymentReference: parsed.data.paymentReference } });
        await notifyUsers(tx, [paid.investor.userId], { type: 'SUCCESS', title: 'Capital call payment received', message: `${money(paid.amount)} for ${paid.title} is confirmed.`, link: '/portal/capital-calls' });
      }
      return result;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Payment reference is already in use' } });
    }
    throw error;
  }
  if (updated.count !== 1) return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Capital call is missing or already paid' } });
  const call = await prisma.capitalCall.findUniqueOrThrow({ where: { id: req.params.id } });
  return res.status(200).json({ success: true, data: mapCall(call) });
}
