import { Request, Response } from 'express';
import prisma from '../config/database';
import { notifyUsers } from '../services/notification.service';
import { z } from 'zod';
import { recordAudit } from '../lib/audit';
import { emailDeliveryConfigured, queueEmail } from '../services/email.service';
import { Prisma } from '@prisma/client';


/** Everything an admin needs at a glance: work waiting on the team, money movement and system health. */
export async function getDashboard(req: Request, res: Response) {
  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const stuckSince = new Date(now.getTime() - 15 * 60 * 1000);

  const [
    registrationsToReview,
    registrationsUnconfirmed,
    newRequests,
    awaitingFunds,
    funded,
    fundedLast30,
    callsOutstanding,
    callsOverdue,
    unreadMessages,
    unreadConversations,
    failedEmails,
    stuckEmails,
    activeInvestors,
    companies,
    holdingValue,
    openOpportunities,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'INVESTOR', status: 'PENDING', emailVerifiedAt: { not: null }, investors: { some: { eligibilityStatus: 'PENDING' } } } }),
    prisma.user.count({ where: { role: 'INVESTOR', status: 'PENDING', emailVerifiedAt: null } }),
    prisma.investmentRequest.aggregate({ where: { status: 'PENDING' }, _count: true, _sum: { amount: true } }),
    prisma.investmentRequest.aggregate({ where: { status: 'CONTACTED' }, _count: true, _sum: { amount: true } }),
    prisma.investmentRequest.aggregate({ where: { status: 'FUNDED' }, _count: true, _sum: { amount: true } }),
    prisma.investmentRequest.aggregate({ where: { status: 'FUNDED', verifiedAt: { gte: monthAgo } }, _sum: { amount: true } }),
    prisma.capitalCall.aggregate({ where: { status: 'PENDING' }, _count: true, _sum: { amount: true } }),
    prisma.capitalCall.count({ where: { status: 'PENDING', dueDate: { lt: now } } }),
    prisma.message.count({ where: { fromTeam: false, read: false } }),
    prisma.conversation.count({ where: { messages: { some: { fromTeam: false, read: false } } } }),
    prisma.emailOutbox.count({ where: { status: 'FAILED' } }),
    prisma.emailOutbox.count({ where: { status: { in: ['PENDING', 'SENDING'] }, createdAt: { lt: stuckSince } } }),
    prisma.user.count({ where: { role: 'INVESTOR', status: 'ACTIVE' } }),
    prisma.company.count(),
    prisma.$queryRaw<{ value: Prisma.Decimal | null }[]>`SELECT SUM("shares" * "currentPrice") AS value FROM "PortfolioHolding" WHERE "status" = 'ACTIVE'`,
    prisma.opportunity.findMany({
      where: { status: 'OPEN' },
      orderBy: [{ closesAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
      take: 6,
      select: {
        id: true, title: true, targetAmount: true, raisedAmount: true, closesAt: true,
        company: { select: { name: true } },
        _count: { select: { investmentRequests: { where: { status: { in: ['PENDING', 'CONTACTED'] } } } } },
      },
    }),
    prisma.auditLog.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      select: { id: true, action: true, entityType: true, createdAt: true, actor: { select: { name: true, email: true } } },
    }),
  ]);

  const amount = (value: Prisma.Decimal | null | undefined) => Number(value ?? 0);

  return res.status(200).json({
    success: true,
    data: {
      attention: {
        registrationsToReview,
        registrationsUnconfirmed,
        newRequests: { count: newRequests._count, amount: amount(newRequests._sum.amount) },
        awaitingFunds: { count: awaitingFunds._count, amount: amount(awaitingFunds._sum.amount) },
        capitalCallsOutstanding: { count: callsOutstanding._count, amount: amount(callsOutstanding._sum.amount), overdue: callsOverdue },
        unreadMessages: { messages: unreadMessages, conversations: unreadConversations },
        email: { failed: failedEmails, stuck: stuckEmails, configured: emailDeliveryConfigured() },
      },
      totals: {
        activeInvestors,
        companies,
        recordedHoldingValue: amount(holdingValue[0]?.value),
        fundedTotal: amount(funded._sum.amount),
        fundedCount: funded._count,
        fundedLast30Days: amount(fundedLast30._sum.amount),
      },
      openOpportunities: openOpportunities.map(o => ({
        id: o.id,
        title: o.title,
        companyName: o.company.name,
        targetAmount: amount(o.targetAmount),
        raisedAmount: amount(o.raisedAmount),
        closesAt: o.closesAt,
        openRequests: o._count.investmentRequests,
      })),
      recentActivity: recentActivity.map(a => ({
        id: a.id,
        action: a.action,
        entityType: a.entityType,
        createdAt: a.createdAt,
        actor: a.actor?.name || a.actor?.email || 'System',
      })),
    },
  });
}

export async function getUsers(req: Request, res: Response) {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, status: true, createdAt: true, emailVerifiedAt: true, investors: true },
    orderBy: { createdAt: 'desc' },
  });

  return res.status(200).json({
    success: true,
    data: users.map((u) => ({
      ...u,
      investors: u.investors.map((inv) => ({
        ...inv,
        totalInvested: Number(inv.totalInvested),
        netWorth: Number(inv.netWorth),
      })),
    })),
  });
}

export async function getUser(req: Request, res: Response) {
  const { id } = req.params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true, email: true, name: true, role: true, status: true, createdAt: true, emailVerifiedAt: true,
      investors: {
        include: {
          portfolioHoldings: {
            include: { company: true },
          },
        },
      },
    },
  });

  if (!user) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'User not found' },
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      ...user,
      investors: user.investors.map((inv) => ({
        ...inv,
        totalInvested: Number(inv.totalInvested),
        netWorth: Number(inv.netWorth),
        portfolioHoldings: inv.portfolioHoldings.map((h) => ({
          ...h,
          shares: Number(h.shares),
          purchasePrice: Number(h.purchasePrice),
          currentPrice: Number(h.currentPrice),
        })),
      })),
    },
  });
}

export async function updateUser(req: Request, res: Response) {
  const { id } = req.params;
  const parsed = z.object({ status: z.enum(['ACTIVE', 'INACTIVE']) }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'A valid account status is required' } });
  const existing = await prisma.user.findUnique({ where: { id }, select: { role: true, investors: { select: { eligibilityStatus: true } } } });
  if (!existing) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
  if (existing.role === 'ADMIN') return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Admin accounts cannot be changed here' } });
  if (parsed.data.status === 'ACTIVE' && existing.investors[0]?.eligibilityStatus !== 'APPROVED') {
    return res.status(409).json({ success: false, error: { code: 'ELIGIBILITY_REQUIRED', message: 'Record an approved eligibility review before activating this investor' } });
  }

  const user = await prisma.user.update({
    where: { id },
    data: { status: parsed.data.status },
    select: { id: true, email: true, name: true, role: true, status: true, createdAt: true, emailVerifiedAt: true, investors: true },
  });
  if (parsed.data.status === 'INACTIVE') await prisma.refreshToken.deleteMany({ where: { userId: id } });

  return res.status(200).json({
    success: true,
    data: user,
  });
}

const eligibilityReviewSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  evidenceReference: z.string().trim().min(8).max(160),
  note: z.string().trim().max(2000).default(''),
  attested: z.literal(true),
}).strict();

export async function reviewInvestorEligibility(req: Request, res: Response) {
  const parsed = eligibilityReviewSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Decision, evidence reference and review attestation are required' } });
  const user = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true, email: true, name: true, role: true, emailVerifiedAt: true, investors: { select: { id: true } } } });
  if (!user || user.role !== 'INVESTOR' || !user.investors[0]) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Investor account not found' } });
  if (parsed.data.decision === 'APPROVED' && !user.emailVerifiedAt) {
    return res.status(409).json({ success: false, error: { code: 'EMAIL_NOT_VERIFIED', message: 'This investor has not confirmed their email address yet. Approve them once they have.' } });
  }

  const result = await prisma.$transaction(async tx => {
    await tx.eligibilityReview.create({ data: {
      investorId: user.investors[0].id,
      reviewerId: req.user!.userId,
      decision: parsed.data.decision,
      evidenceReference: parsed.data.evidenceReference,
      note: parsed.data.note,
    } });
    await tx.investor.update({ where: { id: user.investors[0].id }, data: {
      eligibilityStatus: parsed.data.decision,
      eligibilityReviewedAt: new Date(),
      eligibilityReviewedById: req.user!.userId,
      eligibilityEvidenceRef: parsed.data.evidenceReference,
    } });
    if (parsed.data.decision === 'REJECTED') await tx.refreshToken.deleteMany({ where: { userId: user.id } });
    if (parsed.data.decision === 'APPROVED') {
      await notifyUsers(tx, [user.id], { type: 'SUCCESS', title: 'Your account is approved', message: 'Your TerraVest investor account is approved. You can now sign in, review opportunities and submit investment requests.', link: '/portal/opportunities', emailAction: 'Sign in to the portal' });
    } else {
      // They cannot sign in any more, so email is the only way to reach them.
      await queueEmail(tx, user.email, {
        subject: 'Your TerraVest account application',
        heading: user.name ? `Dear ${user.name}` : undefined,
        paragraphs: [
          'Thank you for your interest in TerraVest. After reviewing your application, we are not able to open an investor account for you at this time.',
          'If you think this is a mistake or your circumstances change, reply to this email and our team will take another look.',
        ],
      });
    }
    await recordAudit(tx, { actorId: req.user!.userId, action: `investor.eligibility_${parsed.data.decision.toLowerCase()}`, entityType: 'User', entityId: user.id, details: { evidenceReference: parsed.data.evidenceReference } });
    return tx.user.update({ where: { id: user.id }, data: { status: parsed.data.decision === 'APPROVED' ? 'ACTIVE' : 'INACTIVE' },
      select: { id: true, email: true, name: true, role: true, status: true, createdAt: true, emailVerifiedAt: true, investors: true } });
  });
  return res.status(200).json({ success: true, data: result });
}

export async function getPortfolios(req: Request, res: Response) {
  const investors = await prisma.investor.findMany({
    include: {
      user: true,
      portfolioHoldings: {
        include: { company: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return res.status(200).json({
    success: true,
    data: investors.map((inv) => {
      const holdings = inv.portfolioHoldings.map((h) => ({
        ...h,
        shares: Number(h.shares),
        purchasePrice: Number(h.purchasePrice),
        currentPrice: Number(h.currentPrice),
        value: Number(h.shares) * Number(h.currentPrice),
        company: {
          ...h.company,
          valuation: Number(h.company.valuation),
          revenue: Number(h.company.revenue),
        },
      }));
      const totalValue = holdings.filter((h) => h.status === 'ACTIVE').reduce((sum, h) => sum + h.value, 0);
      const status = holdings.length === 0
        ? 'PENDING'
        : holdings.some((h) => h.status === 'ACTIVE')
          ? 'ACTIVE'
          : holdings.some((h) => h.status === 'PENDING')
            ? 'PENDING'
            : 'EXITED';
      return {
        id: inv.id,
        userId: inv.userId,
        email: inv.email,
        name: inv.user?.name || `${inv.firstName} ${inv.lastName}`,
        totalInvested: holdings.filter((h) => h.status === 'ACTIVE').reduce((sum, h) => sum + h.shares * h.purchasePrice, 0),
        totalValue,
        holdingsCount: holdings.length,
        status,
        holdings,
      };
    }),
  });
}

