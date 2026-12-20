import { Request, Response } from 'express';
import { Company, Prisma } from '@prisma/client';
import prisma from '../config/database';
import { investorDocumentWhere, documentListSelect, mapDocument } from './document.controller';

function mapCompany(comp: Company) {
  return {
    ...comp,
    valuation: Number(comp.valuation),
    revenue: Number(comp.revenue),
    metrics: {
      revenueGrowth: Number(comp.metricsRevenueGrowth),
      profitMargin: Number(comp.metricsProfitMargin),
      customerCount: comp.metricsCustomerCount,
      marketShare: Number(comp.metricsMarketShare),
    },
  };
}

function mapPortfolioHolding(h: Prisma.PortfolioHoldingGetPayload<{ include: { company: true } }>) {
  const shares = Number(h.shares);
  const purchasePrice = Number(h.purchasePrice);
  const currentPrice = Number(h.currentPrice);
  const value = shares * currentPrice;
  const cost = shares * purchasePrice;
  const change = value - cost;
  const changePercent = cost > 0 ? (change / cost) * 100 : 0;
  return {
    ...h,
    company: mapCompany(h.company),
    shares,
    purchasePrice,
    currentPrice,
    value,
    change,
    changePercent,
  };
}

export async function getDashboard(req: Request, res: Response) {
  const userId = req.user?.userId;

  const investor = await prisma.investor.findUnique({
    where: { userId },
    include: {
      portfolioHoldings: {
        include: { company: true },
      },
    },
  });

  if (!investor) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Investor not found' },
    });
  }

  const holdings = investor.portfolioHoldings.filter(h => h.status === 'ACTIVE').map(mapPortfolioHolding);
  const totalValue = holdings.reduce((sum: number, h: { value: number }) => sum + h.value, 0);
  const totalInvested = holdings.reduce((sum: number, h: { shares: number; purchasePrice: number }) => sum + h.shares * h.purchasePrice, 0);
  const totalReturn = totalValue - totalInvested;

  const unreadNotifications = await prisma.notification.count({
    where: { userId, read: false },
  });

  return res.status(200).json({
    success: true,
    data: {
      portfolioValue: totalValue,
      totalInvested,
      totalReturn,
      totalReturnPercent: totalInvested > 0 ? (totalReturn / totalInvested) * 100 : 0,
      companyCount: holdings.length,
      unreadNotifications,
    },
  });
}

export async function getPortfolio(req: Request, res: Response) {
  const userId = req.user?.userId;
  const investor = await prisma.investor.findUnique({
    where: { userId },
    include: {
      portfolioHoldings: {
        include: { company: true },
      },
    },
  });

  if (!investor) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Investor not found' },
    });
  }

  return res.status(200).json({
    success: true,
    data: investor.portfolioHoldings.map(mapPortfolioHolding),
  });
}

export async function getCompanies(req: Request, res: Response) {
  const companies = await prisma.company.findMany();
  return res.status(200).json({
    success: true,
    data: companies.map(mapCompany),
  });
}

export async function getOpportunities(req: Request, res: Response) {
  const opportunities = await prisma.opportunity.findMany({
    include: { company: true },
    orderBy: { createdAt: 'desc' },
  });

  return res.status(200).json({
    success: true,
    data: opportunities.map((o) => ({
      ...o,
      company: mapCompany(o.company),
      targetAmount: Number(o.targetAmount),
      raisedAmount: Number(o.raisedAmount),
      minInvestment: Number(o.minimumInvestment),
      minimumInvestment: Number(o.minimumInvestment),
      maxInvestment: o.maxInvestment ? Number(o.maxInvestment) : undefined,
      unitPrice: Number(o.unitPrice),
      isAcceptingRequests: o.status === 'OPEN' && (!o.closesAt || o.closesAt > new Date()),
    })),
  });
}

export async function getCapitalCalls(req: Request, res: Response) {
  const userId = req.user?.userId;
  const investor = await prisma.investor.findUnique({
    where: { userId },
    include: {
      capitalCalls: {
        orderBy: { dueDate: 'asc' },
        // Internal approver ids stay out of the investor's view.
        select: { id: true, title: true, description: true, amount: true, dueDate: true, paidAt: true, paymentReference: true, status: true, createdAt: true },
      },
    },
  });

  if (!investor) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Investor not found' },
    });
  }

  return res.status(200).json({
    success: true,
    data: investor.capitalCalls.map((c) => ({
      ...c,
      amount: Number(c.amount),
    })),
  });
}

export async function getTaxDocuments(req: Request, res: Response) {
  const userId = req.user?.userId;
  const documents = await prisma.document.findMany({
    where: {
      AND: [
        {
          OR: [
            { category: { in: ['Tax', 'K-1', '1099', 'Statement'] } },
            { name: { contains: 'K-1', mode: 'insensitive' } },
            { name: { contains: '1099', mode: 'insensitive' } },
            { name: { contains: 'Tax', mode: 'insensitive' } },
          ],
        },
        investorDocumentWhere(userId!),
      ],
    },
    select: documentListSelect,
    orderBy: { createdAt: 'desc' },
  });

  return res.status(200).json({
    success: true,
    data: documents.map(mapDocument),
  });
}

export async function getCompliance(req: Request, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      emailVerifiedAt: true,
      investors: { select: { eligibilityStatus: true, eligibilityReviewedAt: true } },
    },
  });
  const investor = user?.investors[0];
  return res.status(200).json({
    success: true,
    data: {
      emailConfirmedAt: user?.emailVerifiedAt ?? null,
      eligibilityStatus: investor?.eligibilityStatus ?? 'PENDING',
      eligibilityReviewedAt: investor?.eligibilityReviewedAt ?? null,
    },
  });
}
