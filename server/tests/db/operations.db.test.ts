/**
 * End-to-end API tests against a real PostgreSQL database.
 * Run with: TEST_DATABASE_URL=postgresql://... npm run test:db
 * The database is wiped before each run: never point this at real data.
 */
import { api, createAdmin, login as signIn, password, prisma } from './helpers';
import { registerApprovedInvestor as registerAndApprove } from './helpers';

async function login(email: string) {
  return signIn(email);
}

async function registerApprovedInvestor(email: string, adminToken: string) {
  const { userId } = await registerAndApprove(email, adminToken);
  return prisma.user.findUniqueOrThrow({ where: { id: userId } });
}

beforeAll(async () => {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map(t => `"${t.tablename}"`).join(', ')} CASCADE`);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('investment lifecycle', () => {
  let adminA: string;
  let adminB: string;
  let adminAId: string;
  let investor: string;
  let investorUserId: string;
  let companyId: string;
  let opportunityId: string;
  let requestId: string;

  it('keeps new investors out until eligibility is approved', async () => {
    adminAId = (await createAdmin('a@admin.test')).id;
    await createAdmin('b@admin.test');
    adminA = (await login('a@admin.test')).accessToken;
    adminB = (await login('b@admin.test')).accessToken;

    await api().post('/api/auth/register').send({ email: 'early@investor.test', password, name: 'Early' });
    const denied = await api().post('/api/auth/login').send({ email: 'early@investor.test', password });
    expect(denied.status).toBe(403);

    investorUserId = (await registerApprovedInvestor('inv@investor.test', adminA)).id;
    investor = (await login('inv@investor.test')).accessToken;
  });

  it('lets an admin create a company and an opportunity with validated limits', async () => {
    const company = await api().post('/api/admin/companies').set('Authorization', `Bearer ${adminA}`)
      .send({ name: 'Solar Co', sector: 'Energy', valuation: 1000000, revenue: 0, employees: 12 });
    expect(company.status).toBe(201);
    companyId = company.body.data.id;

    const bad = await api().post('/api/admin/opportunities').set('Authorization', `Bearer ${adminA}`)
      .send({ companyId, title: 'Series A', targetAmount: 10000, minimumInvestment: 20000 });
    expect(bad.status).toBe(400);

    const created = await api().post('/api/admin/opportunities').set('Authorization', `Bearer ${adminA}`)
      .send({ companyId, title: 'Series A', targetAmount: 10000, minimumInvestment: 1000, maxInvestment: 8000, unitPrice: 10, terms: '5-year hold', riskDisclosure: 'Capital at risk' });
    expect(created.status).toBe(201);
    expect(created.body.data.unitPrice).toBe(10);
    opportunityId = created.body.data.id;
  });

  it('validates investor requests', async () => {
    const auth = { Authorization: `Bearer ${investor}` };
    expect((await api().post('/api/portal/investment-requests').set(auth).send({ opportunityId, amount: 999 })).status).toBe(400);
    const ok = await api().post('/api/portal/investment-requests').set(auth).send({ opportunityId, amount: 3000 });
    expect(ok.status).toBe(201);
    expect(ok.body.data.status).toBe('PENDING');
    requestId = ok.body.data.id;
    expect((await api().post('/api/portal/investment-requests').set(auth).send({ opportunityId, amount: 2000 })).status).toBe(409);
  });

  it('requires contact, a published payment configuration and the designated approver before funding', async () => {
    const asA = { Authorization: `Bearer ${adminA}` };
    const asB = { Authorization: `Bearer ${adminB}` };
    const fund = (auth: Record<string, string>) =>
      api().patch(`/api/admin/investment-requests/${requestId}`).set(auth).send({ status: 'FUNDED', paymentReference: 'BANK-REF-1' });

    expect((await fund(asA)).status).toBe(409); // not contacted yet
    expect((await api().patch(`/api/admin/investment-requests/${requestId}`).set(asA).send({ status: 'CONTACTED' })).status).toBe(200);
    expect((await fund(asA)).status).toBe(403); // no payment configuration

    const config = await api().post('/api/admin/payment-configurations').set(asA)
      .send({ contactEmail: 'payments@example.test', contactPhone: '', settlementCurrency: 'USD', instructions: 'Contact the payments desk for wire instructions.', paymentApproverId: adminAId });
    expect(config.status).toBe(201);
    expect((await api().post(`/api/admin/payment-configurations/${config.body.data.id}/publish`).set(asA).send({ attested: true })).status).toBe(403);
    expect((await api().post(`/api/admin/payment-configurations/${config.body.data.id}/publish`).set(asB).send({ attested: true })).status).toBe(200);

    expect((await fund(asB)).status).toBe(403); // B is not the approver
    const funded = await fund(asA);
    expect(funded.status).toBe(200);
    expect(funded.body.data.status).toBe('FUNDED');
  });

  it('turns a funded request into a holding and updates totals', async () => {
    const holding = await prisma.portfolioHolding.findUniqueOrThrow({ where: { investmentRequestId: requestId } });
    expect(Number(holding.shares)).toBe(300);
    expect(Number(holding.purchasePrice)).toBe(10);

    const opportunity = await prisma.opportunity.findUniqueOrThrow({ where: { id: opportunityId } });
    expect(Number(opportunity.raisedAmount)).toBe(3000);
    const inv = await prisma.investor.findUniqueOrThrow({ where: { userId: investorUserId } });
    expect(Number(inv.totalInvested)).toBe(3000);

    const portfolio = await api().get('/api/portal/portfolio').set('Authorization', `Bearer ${investor}`);
    expect(portfolio.body.data).toHaveLength(1);
    expect(portfolio.body.data[0].value).toBe(3000);

    const audit = await api().get('/api/admin/audit-log').set('Authorization', `Bearer ${adminA}`);
    expect(audit.body.data.map((e: { action: string }) => e.action)).toEqual(
      expect.arrayContaining(['company.create', 'opportunity.create', 'investment_request.contacted', 'investment_request.funded'])
    );
  });

  it('refuses requests and edits that would break the opportunity', async () => {
    const other = await registerApprovedInvestor('two@investor.test', adminA);
    expect(other).toBeTruthy();
    const second = (await login('two@investor.test')).accessToken;
    const over = await api().post('/api/portal/investment-requests').set('Authorization', `Bearer ${second}`).send({ opportunityId, amount: 7500 });
    expect(over.status).toBe(400); // only 7000 left

    const asA = { Authorization: `Bearer ${adminA}` };
    expect((await api().patch(`/api/admin/opportunities/${opportunityId}`).set(asA).send({ targetAmount: 2000 })).status).toBe(400);
    expect((await api().patch(`/api/admin/opportunities/${opportunityId}`).set(asA).send({ unitPrice: 20 })).status).toBe(409);
    expect((await api().delete(`/api/admin/companies/${companyId}`).set(asA)).status).toBe(409);

    const closed = await api().patch(`/api/admin/opportunities/${opportunityId}`).set(asA).send({ status: 'CLOSED' });
    expect(closed.status).toBe(200);
    expect((await api().post('/api/portal/investment-requests').set('Authorization', `Bearer ${second}`).send({ opportunityId, amount: 1000 })).status).toBe(404);
  });

  it('revalues holdings when a valuation is recorded', async () => {
    const res = await api().post(`/api/admin/companies/${companyId}/valuations`).set('Authorization', `Bearer ${adminA}`)
      .send({ pricePerUnit: 12, effectiveDate: new Date(Date.now() - 1000).toISOString(), note: 'Q4 mark' });
    expect(res.status).toBe(201);
    expect(res.body.data.revaluedHoldings).toBe(1);
    const dashboard = await api().get('/api/portal/dashboard').set('Authorization', `Bearer ${investor}`);
    expect(dashboard.body.data.portfolioValue).toBe(3600);
    expect(dashboard.body.data.totalInvested).toBe(3000);
  });

  it('summarises work and capital on the admin dashboard', async () => {
    const res = await api().get('/api/admin/dashboard').set('Authorization', `Bearer ${adminA}`);
    expect(res.status).toBe(200);
    const { attention, totals, openOpportunities, recentActivity } = res.body.data;
    // early@investor.test registered but never confirmed their email.
    expect(attention.registrationsToReview).toBe(0);
    expect(attention.registrationsUnconfirmed).toBe(1);
    expect(attention.newRequests).toEqual({ count: 0, amount: 0 });
    expect(totals).toMatchObject({ activeInvestors: 2, companies: 1, fundedTotal: 3000, fundedCount: 1, fundedLast30Days: 3000, recordedHoldingValue: 3600 });
    expect(openOpportunities).toHaveLength(0); // closed above
    expect(recentActivity[0].action).toBe('valuation.record');
    expect((await api().get('/api/admin/dashboard').set('Authorization', `Bearer ${investor}`)).status).toBe(403);
  });
});

describe('sessions', () => {
  it('rotates refresh tokens and revokes them on logout', async () => {
    const first = await login('inv@investor.test');
    const rotated = await api().post('/api/auth/refresh').send({ refreshToken: first.refreshToken });
    expect(rotated.status).toBe(200);
    expect((await api().post('/api/auth/refresh').send({ refreshToken: first.refreshToken })).status).toBe(401);

    await api().post('/api/auth/logout').send({ refreshToken: rotated.body.data.refreshToken });
    expect((await api().post('/api/auth/refresh').send({ refreshToken: rotated.body.data.refreshToken })).status).toBe(401);
  });
});

describe('password change', () => {
  it('ends other sessions but keeps this device signed in', async () => {
    const other = await login('inv@investor.test');
    const current = await login('inv@investor.test');
    const res = await api().post('/api/auth/change-password').set('Authorization', `Bearer ${current.accessToken}`)
      .send({ currentPassword: password, newPassword: 'another-long-password' });
    expect(res.status).toBe(200);
    expect((await api().post('/api/auth/refresh').send({ refreshToken: other.refreshToken })).status).toBe(401);
    expect((await api().post('/api/auth/refresh').send({ refreshToken: res.body.data.refreshToken })).status).toBe(200);
    // restore for later tests
    await api().post('/api/auth/change-password').set('Authorization', `Bearer ${res.body.data.accessToken}`)
      .send({ currentPassword: 'another-long-password', newPassword: password });
  });
});

describe('documents', () => {
  it('shows investors shared documents and their own, never another investor’s', async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'a@admin.test' } });
    const mine = await prisma.investor.findUniqueOrThrow({ where: { email: 'inv@investor.test' } });
    const theirs = await prisma.investor.findUniqueOrThrow({ where: { email: 'two@investor.test' } });
    await prisma.document.createMany({ data: [
      { name: 'Shared', fileType: 'PDF', url: 'x', uploadedById: admin.id },
      { name: 'Mine', fileType: 'PDF', url: 'x', uploadedById: admin.id, investorId: mine.id },
      { name: 'Theirs', fileType: 'PDF', url: 'x', uploadedById: admin.id, investorId: theirs.id },
    ] });
    const token = (await login('inv@investor.test')).accessToken;
    const res = await api().get('/api/portal/documents').set('Authorization', `Bearer ${token}`);
    expect(res.body.data.map((d: { name: string }) => d.name).sort()).toEqual(['Mine', 'Shared']);
  });
});
