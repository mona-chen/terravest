import { api, bearer, createAdmin, login, prisma, registerApprovedInvestor, resetDatabase } from './helpers';

let admin: string;
let investor: string;
let investorId: string;
let adminId: string;

beforeAll(async () => {
  await resetDatabase();
  adminId = (await createAdmin('desk@admin.test')).id;
  admin = (await login('desk@admin.test')).accessToken;
  investorId = (await registerApprovedInvestor('carla@investor.test', admin)).investorId;
  investor = (await login('carla@investor.test')).accessToken;
});

afterAll(() => prisma.$disconnect());

it('reports the real eligibility review on the compliance page', async () => {
  const res = await api().get('/api/portal/compliance').set(bearer(investor));
  expect(res.status).toBe(200);
  expect(res.body.data.eligibilityStatus).toBe('APPROVED');
  expect(res.body.data.eligibilityReviewedAt).toEqual(expect.any(String));
  expect(res.body.data.emailConfirmedAt).toEqual(expect.any(String));
});

it('only hands out absolute web links for documents without a stored file', async () => {
  const make = (name: string, url: string) => prisma.document.create({
    data: { name, url, category: 'Report', fileType: 'PDF', size: '1 KB', accessLevel: 'INVESTORS', investorId, uploadedById: adminId },
  });
  const web = await make('Web link', 'https://example.com/report.pdf');
  const relative = await make('Relative link', 'x');
  const script = await make('Script link', 'javascript:alert(1)');

  const ok = await api().get(`/api/portal/documents/${web.id}/download`).set(bearer(investor));
  expect(ok.status).toBe(200);
  expect(ok.body.data.externalUrl).toBe('https://example.com/report.pdf');

  for (const doc of [relative, script]) {
    const res = await api().get(`/api/portal/documents/${doc.id}/download`).set(bearer(investor));
    expect(res.status).toBe(404);
  }
});

it('keeps internal approver ids out of the investor capital call list', async () => {
  await prisma.capitalCall.create({ data: { investorId, title: 'Tranche 1', amount: 500, dueDate: new Date(Date.now() - 86_400_000) } });
  const res = await api().get('/api/portal/capital-calls').set(bearer(investor));
  expect(res.status).toBe(200);
  expect(res.body.data).toHaveLength(1);
  expect(res.body.data[0]).toMatchObject({ title: 'Tranche 1', amount: 500, status: 'PENDING' });
  expect(res.body.data[0]).not.toHaveProperty('verifiedById');
});
