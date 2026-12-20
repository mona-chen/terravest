import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../config/database';
import { recordAudit } from '../lib/audit';
import { fail, ok, moneySchema, toNumber, validationMessage, isUniqueViolation } from '../lib/http';
import { money, notifyApprovedInvestors, notifyUsers } from '../services/notification.service';

// ---------- Companies ----------

const companyFields = {
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(5000).default(''),
  sector: z.string().trim().min(2).max(80),
  founded: z.string().trim().max(20).default(''),
  headquarters: z.string().trim().max(160).default(''),
  website: z.string().trim().url().max(300).nullable().optional(),
  valuation: z.number().finite().min(0).default(0),
  revenue: z.number().finite().min(0).default(0),
  employees: z.number().int().min(0).default(0),
};
const companyCreateSchema = z.object(companyFields).strict();
const companyUpdateSchema = z
  .object({
    name: companyFields.name,
    description: z.string().trim().max(5000),
    sector: companyFields.sector,
    founded: z.string().trim().max(20),
    headquarters: z.string().trim().max(160),
    website: companyFields.website,
    valuation: z.number().finite().min(0),
    revenue: z.number().finite().min(0),
    employees: z.number().int().min(0),
  })
  .partial()
  .strict();

function mapCompany(c: Prisma.CompanyGetPayload<{ include: { _count: { select: { portfolioHoldings: true; opportunities: true } } } }> | Prisma.CompanyGetPayload<object>) {
  return {
    ...c,
    valuation: Number(c.valuation),
    revenue: Number(c.revenue),
    metricsRevenueGrowth: Number(c.metricsRevenueGrowth),
    metricsProfitMargin: Number(c.metricsProfitMargin),
    metricsMarketShare: Number(c.metricsMarketShare),
  };
}

export async function listCompanies(_req: Request, res: Response) {
  const companies = await prisma.company.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { portfolioHoldings: true, opportunities: true } },
      valuations: { orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }], take: 1 },
    },
  });
  return ok(
    res,
    companies.map(({ valuations, ...c }) => ({
      ...mapCompany(c),
      latestValuation: valuations[0]
        ? { pricePerUnit: Number(valuations[0].pricePerUnit), effectiveDate: valuations[0].effectiveDate }
        : null,
    }))
  );
}

export async function createCompany(req: Request, res: Response) {
  const parsed = companyCreateSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  try {
    const company = await prisma.$transaction(async tx => {
      const created = await tx.company.create({ data: parsed.data });
      await recordAudit(tx, { actorId: req.user!.userId, action: 'company.create', entityType: 'Company', entityId: created.id, details: { name: created.name } });
      return created;
    });
    return ok(res, mapCompany(company), 201);
  } catch (error) {
    if (isUniqueViolation(error)) return fail(res, 409, 'CONFLICT', 'A company with this name already exists');
    throw error;
  }
}

export async function updateCompany(req: Request, res: Response) {
  const parsed = companyUpdateSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  const existing = await prisma.company.findUnique({ where: { id: req.params.id } });
  if (!existing) return fail(res, 404, 'NOT_FOUND', 'Company not found');
  try {
    const company = await prisma.$transaction(async tx => {
      const updated = await tx.company.update({ where: { id: existing.id }, data: parsed.data });
      await recordAudit(tx, { actorId: req.user!.userId, action: 'company.update', entityType: 'Company', entityId: existing.id, details: { changed: Object.keys(parsed.data) } });
      return updated;
    });
    return ok(res, mapCompany(company));
  } catch (error) {
    if (isUniqueViolation(error)) return fail(res, 409, 'CONFLICT', 'A company with this name already exists');
    throw error;
  }
}

export async function deleteCompany(req: Request, res: Response) {
  const company = await prisma.company.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { portfolioHoldings: true, opportunities: true, documents: true, valuations: true } } },
  });
  if (!company) return fail(res, 404, 'NOT_FOUND', 'Company not found');
  const { portfolioHoldings, opportunities, documents, valuations } = company._count;
  if (portfolioHoldings + opportunities + documents + valuations > 0) {
    return fail(res, 409, 'IN_USE', 'This company has opportunities, holdings, documents or valuations and cannot be deleted');
  }
  await prisma.$transaction(async tx => {
    await tx.company.delete({ where: { id: company.id } });
    await recordAudit(tx, { actorId: req.user!.userId, action: 'company.delete', entityType: 'Company', entityId: company.id, details: { name: company.name } });
  });
  return res.status(204).send();
}

// ---------- Valuations ----------

const valuationSchema = z
  .object({
    pricePerUnit: z.number().finite().positive().max(1_000_000_000),
    effectiveDate: z.string().datetime(),
    note: z.string().trim().max(1000).default(''),
  })
  .strict();

export async function listValuations(req: Request, res: Response) {
  const items = await prisma.valuation.findMany({
    where: { companyId: req.params.id },
    include: { recordedBy: { select: { name: true, email: true } } },
    orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }],
  });
  return ok(res, items.map(v => ({ ...v, pricePerUnit: Number(v.pricePerUnit) })));
}

export async function recordValuation(req: Request, res: Response) {
  const parsed = valuationSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  const effectiveDate = new Date(parsed.data.effectiveDate);
  if (effectiveDate > new Date()) return fail(res, 400, 'VALIDATION_ERROR', 'A valuation cannot take effect in the future');
  const company = await prisma.company.findUnique({ where: { id: req.params.id } });
  if (!company) return fail(res, 404, 'NOT_FOUND', 'Company not found');

  const result = await prisma.$transaction(async tx => {
    const latest = await tx.valuation.findFirst({ where: { companyId: company.id }, orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }] });
    const valuation = await tx.valuation.create({
      data: { companyId: company.id, pricePerUnit: new Prisma.Decimal(parsed.data.pricePerUnit), effectiveDate, note: parsed.data.note, recordedById: req.user!.userId },
    });
    // Only the most recent valuation drives current holding prices; back-dated entries are history.
    let revalued = 0;
    if (!latest || effectiveDate >= latest.effectiveDate) {
      const updated = await tx.portfolioHolding.updateMany({ where: { companyId: company.id, status: 'ACTIVE' }, data: { currentPrice: valuation.pricePerUnit } });
      revalued = updated.count;
      if (revalued > 0) {
        const holders = await tx.portfolioHolding.findMany({ where: { companyId: company.id, status: 'ACTIVE' }, select: { investor: { select: { userId: true } } } });
        await notifyUsers(tx, holders.map(h => h.investor.userId), {
          title: `${company.name} revalued`,
          message: `Your holding is now valued at ${money(valuation.pricePerUnit)} per unit.`,
          link: '/portal/portfolio',
        });
      }
    }
    await recordAudit(tx, {
      actorId: req.user!.userId,
      action: 'valuation.record',
      entityType: 'Company',
      entityId: company.id,
      details: { pricePerUnit: parsed.data.pricePerUnit, effectiveDate: parsed.data.effectiveDate, revaluedHoldings: revalued },
    });
    return { valuation, revalued };
  });
  return ok(res, { ...result.valuation, pricePerUnit: Number(result.valuation.pricePerUnit), revaluedHoldings: result.revalued }, 201);
}

// ---------- Opportunities ----------

const opportunityBase = z.object({
  companyId: z.string().uuid(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(10000).default(''),
  terms: z.string().trim().max(10000).default(''),
  riskDisclosure: z.string().trim().max(10000).default(''),
  targetAmount: moneySchema,
  minimumInvestment: moneySchema,
  maxInvestment: moneySchema.nullable().optional(),
  unitPrice: z.number().finite().positive().max(1_000_000_000).default(1),
  closesAt: z.string().datetime().nullable().optional(),
});
const opportunityCreateSchema = opportunityBase.strict();
const opportunityUpdateSchema = opportunityBase.omit({ companyId: true }).partial().extend({ status: z.enum(['OPEN', 'CLOSED']).optional() }).strict();

type OpportunityRow = Prisma.OpportunityGetPayload<{ include: { company: true } }>;

export function mapOpportunity(o: OpportunityRow & { _count?: { investmentRequests: number } }) {
  return {
    ...o,
    company: mapCompany(o.company),
    targetAmount: Number(o.targetAmount),
    raisedAmount: Number(o.raisedAmount),
    minimumInvestment: Number(o.minimumInvestment),
    maxInvestment: toNumber(o.maxInvestment),
    unitPrice: Number(o.unitPrice),
  };
}

function checkLimits(v: { targetAmount: number; minimumInvestment: number; maxInvestment?: number | null }) {
  if (v.minimumInvestment > v.targetAmount) return 'The minimum investment cannot exceed the target amount';
  if (v.maxInvestment != null && v.maxInvestment < v.minimumInvestment) return 'The maximum investment cannot be below the minimum';
  if (v.maxInvestment != null && v.maxInvestment > v.targetAmount) return 'The maximum investment cannot exceed the target amount';
  return null;
}

export async function listOpportunities(_req: Request, res: Response) {
  const items = await prisma.opportunity.findMany({
    include: { company: true, _count: { select: { investmentRequests: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return ok(res, items.map(mapOpportunity));
}

export async function createOpportunity(req: Request, res: Response) {
  const parsed = opportunityCreateSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  const limitError = checkLimits(parsed.data);
  if (limitError) return fail(res, 400, 'VALIDATION_ERROR', limitError);
  if (parsed.data.closesAt && new Date(parsed.data.closesAt) <= new Date()) return fail(res, 400, 'VALIDATION_ERROR', 'The closing date must be in the future');
  const company = await prisma.company.findUnique({ where: { id: parsed.data.companyId } });
  if (!company) return fail(res, 404, 'NOT_FOUND', 'Company not found');

  const created = await prisma.$transaction(async tx => {
    const item = await tx.opportunity.create({
      data: {
        companyId: company.id,
        title: parsed.data.title,
        description: parsed.data.description,
        terms: parsed.data.terms,
        riskDisclosure: parsed.data.riskDisclosure,
        targetAmount: new Prisma.Decimal(parsed.data.targetAmount),
        minimumInvestment: new Prisma.Decimal(parsed.data.minimumInvestment),
        maxInvestment: parsed.data.maxInvestment != null ? new Prisma.Decimal(parsed.data.maxInvestment) : null,
        unitPrice: new Prisma.Decimal(parsed.data.unitPrice),
        closesAt: parsed.data.closesAt ? new Date(parsed.data.closesAt) : null,
      },
      include: { company: true },
    });
    await notifyApprovedInvestors(tx, {
      title: 'New investment opportunity',
      message: `${item.title} (${item.company.name}) is open. Minimum ${money(item.minimumInvestment)}.`,
      link: '/portal/opportunities',
    });
    await recordAudit(tx, { actorId: req.user!.userId, action: 'opportunity.create', entityType: 'Opportunity', entityId: item.id, details: { title: item.title, targetAmount: parsed.data.targetAmount } });
    return item;
  });
  return ok(res, mapOpportunity(created), 201);
}

export async function updateOpportunity(req: Request, res: Response) {
  const parsed = opportunityUpdateSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  const existing = await prisma.opportunity.findUnique({ where: { id: req.params.id }, include: { _count: { select: { investmentRequests: { where: { status: 'FUNDED' } } } } } });
  if (!existing) return fail(res, 404, 'NOT_FOUND', 'Opportunity not found');

  const data = parsed.data;
  const merged = {
    targetAmount: data.targetAmount ?? Number(existing.targetAmount),
    minimumInvestment: data.minimumInvestment ?? Number(existing.minimumInvestment),
    maxInvestment: data.maxInvestment !== undefined ? data.maxInvestment : toNumber(existing.maxInvestment),
  };
  const limitError = checkLimits(merged);
  if (limitError) return fail(res, 400, 'VALIDATION_ERROR', limitError);
  if (merged.targetAmount < Number(existing.raisedAmount)) return fail(res, 409, 'CONFLICT', 'The target cannot be lower than the amount already raised');
  if (data.unitPrice !== undefined && !new Prisma.Decimal(data.unitPrice).equals(existing.unitPrice) && existing._count.investmentRequests > 0) {
    return fail(res, 409, 'CONFLICT', 'The unit price cannot change after funds have been recorded');
  }
  if (data.status === 'OPEN' && data.closesAt === undefined && existing.closesAt && existing.closesAt <= new Date()) {
    return fail(res, 409, 'CONFLICT', 'Set a new closing date in the future to reopen this opportunity');
  }
  if (data.closesAt && new Date(data.closesAt) <= new Date() && (data.status ?? existing.status) === 'OPEN') {
    return fail(res, 400, 'VALIDATION_ERROR', 'The closing date of an open opportunity must be in the future');
  }

  const updated = await prisma.$transaction(async tx => {
    const item = await tx.opportunity.update({
      where: { id: existing.id },
      data: {
        title: data.title,
        description: data.description,
        terms: data.terms,
        riskDisclosure: data.riskDisclosure,
        status: data.status,
        targetAmount: data.targetAmount !== undefined ? new Prisma.Decimal(data.targetAmount) : undefined,
        minimumInvestment: data.minimumInvestment !== undefined ? new Prisma.Decimal(data.minimumInvestment) : undefined,
        maxInvestment: data.maxInvestment !== undefined ? (data.maxInvestment === null ? null : new Prisma.Decimal(data.maxInvestment)) : undefined,
        unitPrice: data.unitPrice !== undefined ? new Prisma.Decimal(data.unitPrice) : undefined,
        closesAt: data.closesAt !== undefined ? (data.closesAt === null ? null : new Date(data.closesAt)) : undefined,
      },
      include: { company: true },
    });
    await recordAudit(tx, {
      actorId: req.user!.userId,
      action: data.status && data.status !== existing.status ? `opportunity.${data.status === 'OPEN' ? 'reopen' : 'close'}` : 'opportunity.update',
      entityType: 'Opportunity',
      entityId: existing.id,
      details: { changed: Object.keys(data) },
    });
    return item;
  });
  return ok(res, mapOpportunity(updated));
}

// ---------- Holdings ----------

const exitSchema = z.object({ note: z.string().trim().min(3).max(1000) }).strict();

export async function exitHolding(req: Request, res: Response) {
  const parsed = exitSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'A note describing the exit is required');
  const result = await prisma.$transaction(async tx => {
    const updated = await tx.portfolioHolding.updateMany({ where: { id: req.params.id, status: 'ACTIVE' }, data: { status: 'EXITED', exitedAt: new Date() } });
    if (updated.count !== 1) return null;
    await recordAudit(tx, { actorId: req.user!.userId, action: 'holding.exit', entityType: 'PortfolioHolding', entityId: req.params.id, details: { note: parsed.data.note } });
    const holding = await tx.portfolioHolding.findUniqueOrThrow({ where: { id: req.params.id }, include: { investor: { select: { userId: true } }, company: { select: { name: true } } } });
    await notifyUsers(tx, [holding.investor.userId], { title: `${holding.company.name} holding exited`, message: 'The team recorded the exit of this holding. Settlement details follow separately.', link: '/portal/portfolio' });
    const { investor: _investor, company: _company, ...plain } = holding;
    return plain;
  });
  if (!result) return fail(res, 409, 'CONFLICT', 'Holding not found or not active');
  return ok(res, { ...result, shares: Number(result.shares), purchasePrice: Number(result.purchasePrice), currentPrice: Number(result.currentPrice) });
}

// ---------- Audit log ----------

export async function listAuditLog(req: Request, res: Response) {
  const take = Math.min(Number.parseInt(String(req.query.limit ?? '100'), 10) || 100, 500);
  const where: Prisma.AuditLogWhereInput = {};
  if (typeof req.query.entityType === 'string') where.entityType = req.query.entityType;
  if (typeof req.query.entityId === 'string') where.entityId = req.query.entityId;
  const items = await prisma.auditLog.findMany({
    where,
    include: { actor: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take,
  });
  return ok(res, items);
}
