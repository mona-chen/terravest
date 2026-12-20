import { Request, Response } from 'express';
import { Prisma, InvestmentRequest } from '@prisma/client';
import { z } from 'zod';
import prisma from '../config/database';
import { recordAudit } from '../lib/audit';
import { money, notifyAdmins, notifyUsers, investorUserId } from '../services/notification.service';

class OverSubscribedError extends Error {}
const amountSchema = z.object({ opportunityId: z.string().uuid(), amount: z.number().finite().positive().max(1_000_000_000) });
const reviewSchema = z.object({
  status: z.enum(['CONTACTED', 'DECLINED', 'FUNDED']),
  paymentReference: z.string().trim().min(3).max(120).optional(),
});

function mapRequest(item: InvestmentRequest) {
  return { ...item, amount: Number(item.amount) };
}

export async function createInvestmentRequest(req: Request, res: Response) {
  const parsed = amountSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid opportunity and amount are required' } });

  const investor = await prisma.investor.findUnique({ where: { userId: req.user!.userId }, select: { id: true, eligibilityStatus: true } });
  if (investor && investor.eligibilityStatus !== 'APPROVED') {
    return res.status(403).json({ success: false, error: { code: 'ELIGIBILITY_REQUIRED', message: 'Your eligibility review is not complete' } });
  }
  const opportunity = await prisma.opportunity.findUnique({ where: { id: parsed.data.opportunityId } });
  if (!investor || !opportunity || opportunity.status !== 'OPEN' || (opportunity.closesAt && opportunity.closesAt <= new Date())) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Open opportunity not found' } });
  }
  if (opportunity.raisedAmount.plus(parsed.data.amount).greaterThan(opportunity.targetAmount)) {
    return res.status(400).json({ success: false, error: { code: 'AMOUNT_OUT_OF_RANGE', message: 'Amount exceeds the remaining allocation for this opportunity' } });
  }
  const amount = new Prisma.Decimal(parsed.data.amount);
  if (Math.abs(parsed.data.amount * 100 - Math.round(parsed.data.amount * 100)) > 0.000001) {
    return res.status(400).json({ success: false, error: { code: 'AMOUNT_OUT_OF_RANGE', message: 'Use at most two decimal places' } });
  }
  if (amount.lessThan(opportunity.minimumInvestment) || (opportunity.maxInvestment && amount.greaterThan(opportunity.maxInvestment))) {
    return res.status(400).json({ success: false, error: { code: 'AMOUNT_OUT_OF_RANGE', message: 'Amount is outside this opportunity’s investment limits' } });
  }
  const existing = await prisma.investmentRequest.findFirst({
    where: { investorId: investor.id, opportunityId: opportunity.id, status: { in: ['PENDING', 'CONTACTED'] } },
  });
  if (existing) return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'You already have an open request for this opportunity' } });

  let item;
  try {
    item = await prisma.investmentRequest.create({ data: { investorId: investor.id, opportunityId: opportunity.id, amount } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'You already have an open request for this opportunity' } });
    }
    throw error;
  }
  await notifyAdmins(prisma, {
    title: 'New investment request',
    message: `${money(amount)} requested for ${opportunity.title}.`,
    link: '/portal/admin/investment-requests',
  });
  return res.status(201).json({ success: true, data: mapRequest(item) });
}

export async function getMyInvestmentRequests(req: Request, res: Response) {
  const items = await prisma.investmentRequest.findMany({
    where: { investor: { userId: req.user!.userId } },
    include: { opportunity: { select: { title: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return res.status(200).json({ success: true, data: items.map(mapRequest) });
}

export async function getAllInvestmentRequests(_req: Request, res: Response) {
  const items = await prisma.investmentRequest.findMany({
    include: {
      investor: { select: { email: true, user: { select: { name: true } } } },
      opportunity: { select: { title: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return res.status(200).json({ success: true, data: items.map(mapRequest) });
}

export async function reviewInvestmentRequest(req: Request, res: Response) {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success || (parsed.data?.status === 'FUNDED' && !parsed.data.paymentReference)) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid status and payment reference are required for confirmed funds' } });
  }
  const existing = await prisma.investmentRequest.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Request not found' } });
  if (existing.status === 'FUNDED' || existing.status === 'DECLINED') {
    return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'This request is already closed' } });
  }
  if (parsed.data.status === 'FUNDED' && existing.status !== 'CONTACTED') {
    return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Contact the investor and verify the payment before confirming funds' } });
  }
  if (parsed.data.status === 'FUNDED') {
    const configuration = await prisma.paymentConfiguration.findFirst({ where: { status: 'PUBLISHED' }, select: { paymentApproverId: true } });
    if (!configuration || configuration.paymentApproverId !== req.user!.userId) {
      return res.status(403).json({ success: false, error: { code: 'PAYMENT_APPROVER_REQUIRED', message: 'Only the designated payment approver may confirm cleared funds' } });
    }
  }
  const status = parsed.data.status;
  let item: InvestmentRequest | null;
  try {
    item = await prisma.$transaction(async tx => {
      // Conditional update: a concurrent review of the same request changes 0 rows.
      const update = await tx.investmentRequest.updateMany({
        where: { id: existing.id, status: existing.status },
        data: {
          status,
          paymentReference: status === 'FUNDED' ? parsed.data.paymentReference : null,
          verifiedById: status === 'FUNDED' ? req.user!.userId : null,
          verifiedAt: status === 'FUNDED' ? new Date() : null,
        },
      });
      if (update.count !== 1) return null;

      if (status === 'FUNDED') {
        // Lock the opportunity row so two requests funded at once cannot both pass the target check.
        await tx.$queryRaw`SELECT id FROM "Opportunity" WHERE id = ${existing.opportunityId} FOR UPDATE`;
        const opportunity = await tx.opportunity.findUniqueOrThrow({ where: { id: existing.opportunityId } });
        const raised = opportunity.raisedAmount.plus(existing.amount);
        if (raised.greaterThan(opportunity.targetAmount)) throw new OverSubscribedError();
        const latest = await tx.valuation.findFirst({ where: { companyId: opportunity.companyId }, orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }] });
        await tx.portfolioHolding.create({
          data: {
            investorId: existing.investorId,
            companyId: opportunity.companyId,
            investmentRequestId: existing.id,
            shares: existing.amount.dividedBy(opportunity.unitPrice),
            purchasePrice: opportunity.unitPrice,
            currentPrice: latest?.pricePerUnit ?? opportunity.unitPrice,
            status: 'ACTIVE',
          },
        });
        await tx.opportunity.update({ where: { id: opportunity.id }, data: { raisedAmount: raised } });
        await tx.investor.update({ where: { id: existing.investorId }, data: { totalInvested: { increment: existing.amount } } });
      }

      const opportunityTitle = (await tx.opportunity.findUnique({ where: { id: existing.opportunityId }, select: { title: true } }))?.title ?? 'your request';
      const investorUser = await investorUserId(tx, existing.investorId);
      const messages = {
        CONTACTED: { type: 'INFO' as const, title: 'Your request is being processed', message: `The team will contact you about ${opportunityTitle} and payment instructions.`, link: '/portal/opportunities' },
        DECLINED: { type: 'WARNING' as const, title: 'Request declined', message: `Your request for ${opportunityTitle} was declined. Message the team if you have questions.`, link: '/portal/messages' },
        FUNDED: { type: 'SUCCESS' as const, title: 'Funds received', message: `${money(existing.amount)} for ${opportunityTitle} is confirmed and added to your portfolio.`, link: '/portal/portfolio' },
      };
      if (investorUser) await notifyUsers(tx, [investorUser], messages[status]);

      await recordAudit(tx, {
        actorId: req.user!.userId,
        action: `investment_request.${status.toLowerCase()}`,
        entityType: 'InvestmentRequest',
        entityId: existing.id,
        details: status === 'FUNDED' ? { amount: existing.amount.toString(), paymentReference: parsed.data.paymentReference ?? null } : {},
      });
      return tx.investmentRequest.findUniqueOrThrow({ where: { id: existing.id } });
    });
  } catch (error) {
    if (error instanceof OverSubscribedError) {
      return res.status(409).json({ success: false, error: { code: 'OVERSUBSCRIBED', message: 'Recording this amount would exceed the opportunity target. Raise the target first or decline the request.' } });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Payment reference has already been recorded' } });
    }
    throw error;
  }
  if (!item) return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Request changed; refresh and try again' } });
  return res.status(200).json({ success: true, data: mapRequest(item) });
}
