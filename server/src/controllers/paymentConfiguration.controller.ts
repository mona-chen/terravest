import { Request, Response } from 'express';
import prisma from '../config/database';
import { z } from 'zod';

const draftSchema = z.object({
  contactEmail: z.string().trim().email().max(254),
  contactPhone: z.string().trim().max(60).default(''),
  settlementCurrency: z.literal('USD'),
  instructions: z.string().trim().min(30).max(3000),
  paymentApproverId: z.string().uuid(),
}).strict();

export async function getAdminPaymentConfigurations(_req: Request, res: Response) {
  const items = await prisma.paymentConfiguration.findMany({
    include: { createdBy: { select: { name: true, email: true } }, approvedBy: { select: { name: true, email: true } }, paymentApprover: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });
  return res.status(200).json({ success: true, data: items });
}

export async function createPaymentConfiguration(req: Request, res: Response) {
  const parsed = draftSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Valid contact, currency and payment instructions are required' } });
  const approver = await prisma.user.findUnique({ where: { id: parsed.data.paymentApproverId }, select: { role: true, status: true } });
  if (!approver || approver.role !== 'ADMIN' || approver.status !== 'ACTIVE') return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Choose an active admin to confirm payments' } });
  const item = await prisma.paymentConfiguration.create({ data: { ...parsed.data, createdById: req.user!.userId } });
  return res.status(201).json({ success: true, data: item });
}

export async function publishPaymentConfiguration(req: Request, res: Response) {
  if (req.body?.attested !== true) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Independent verification attestation is required' } });
  const result = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(20261008)`;
    const item = await tx.paymentConfiguration.findUnique({ where: { id: req.params.id } });
    if (!item) return { status: 404, message: 'Configuration not found' };
    if (item.status !== 'DRAFT') return { status: 409, message: 'Only a draft can be published' };
    if (item.createdById === req.user!.userId) return { status: 403, message: 'A different admin must verify and publish this configuration' };
    await tx.paymentConfiguration.updateMany({ where: { status: 'PUBLISHED' }, data: { status: 'RETIRED' } });
    const published = await tx.paymentConfiguration.update({ where: { id: item.id }, data: { status: 'PUBLISHED', approvedById: req.user!.userId, approvedAt: new Date() } });
    return { status: 200, item: published };
  });
  if ('message' in result) return res.status(result.status).json({ success: false, error: { code: 'PUBLISH_FAILED', message: result.message } });
  return res.status(200).json({ success: true, data: result.item });
}

export async function getInvestorPaymentConfiguration(_req: Request, res: Response) {
  const item = await prisma.paymentConfiguration.findFirst({ where: { status: 'PUBLISHED' }, orderBy: { approvedAt: 'desc' },
    select: { contactEmail: true, contactPhone: true, settlementCurrency: true, instructions: true, approvedAt: true } });
  return res.status(200).json({ success: true, data: item });
}

export async function getPublicContact(_req: Request, res: Response) {
  const item = await prisma.paymentConfiguration.findFirst({ where: { status: 'PUBLISHED' }, orderBy: { approvedAt: 'desc' },
    select: { contactEmail: true, contactPhone: true } });
  return res.status(200).json({ success: true, data: item });
}
