import { api, bearer, createAdmin, login, prisma, registerApprovedInvestor, resetDatabase } from './helpers';

const PDF = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n');

let admin: string;
let alice: string;
let bob: string;
let aliceInvestorId: string;

beforeAll(async () => {
  await resetDatabase();
  await createAdmin('ops@admin.test');
  admin = (await login('ops@admin.test')).accessToken;
  aliceInvestorId = (await registerApprovedInvestor('alice@investor.test', admin)).investorId;
  await registerApprovedInvestor('bob@investor.test', admin);
  alice = (await login('alice@investor.test')).accessToken;
  bob = (await login('bob@investor.test')).accessToken;
});

afterAll(() => prisma.$disconnect());

describe('notifications', () => {
  it('tells admins about registrations and investors about approval', async () => {
    const adminList = await api().get('/api/notifications').set(bearer(admin));
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.filter((n: { title: string }) => n.title === 'New investor registration')).toHaveLength(2);

    const aliceList = await api().get('/api/notifications').set(bearer(alice));
    expect(aliceList.body.data.map((n: { title: string }) => n.title)).toContain('Your account is approved');
  });

  it('persists read, read-all and delete, and only for the owner', async () => {
    const list = (await api().get('/api/notifications').set(bearer(admin))).body.data;
    expect((await api().patch(`/api/notifications/${list[0].id}/read`).set(bearer(alice))).status).toBe(404);
    expect((await api().patch(`/api/notifications/${list[0].id}/read`).set(bearer(admin))).status).toBe(200);
    expect((await api().get('/api/notifications/unread').set(bearer(admin))).body.data.notifications).toBe(list.length - 1);

    await api().post('/api/notifications/read-all').set(bearer(admin));
    expect((await api().get('/api/notifications/unread').set(bearer(admin))).body.data.notifications).toBe(0);

    expect((await api().delete(`/api/notifications/${list[0].id}`).set(bearer(admin))).status).toBe(204);
    expect((await api().get('/api/notifications').set(bearer(admin))).body.data).toHaveLength(list.length - 1);
  });
});

describe('inbox', () => {
  let conversationId: string;

  it('lets an investor write to the team, and admins see it unread', async () => {
    const started = await api().post('/api/portal/conversations').set(bearer(alice)).send({ subject: 'Wire timing', body: 'When should I send funds?' });
    expect(started.status).toBe(201);
    conversationId = started.body.data.id;

    expect((await api().get('/api/notifications/unread').set(bearer(admin))).body.data.messages).toBe(1);
    const adminList = await api().get('/api/admin/conversations').set(bearer(admin));
    expect(adminList.body.data[0]).toMatchObject({ subject: 'Wire timing', unread: 1 });

    const opened = await api().get(`/api/admin/conversations/${conversationId}`).set(bearer(admin));
    expect(opened.body.data.messages).toHaveLength(1);
    expect((await api().get('/api/notifications/unread').set(bearer(admin))).body.data.messages).toBe(0);
  });

  it('notifies the investor of a reply and keeps threads private', async () => {
    const reply = await api().post(`/api/admin/conversations/${conversationId}/messages`).set(bearer(admin)).send({ body: 'After we confirm your allocation.' });
    expect(reply.status).toBe(201);

    expect((await api().get('/api/notifications/unread').set(bearer(alice))).body.data.messages).toBe(1);
    const notes = (await api().get('/api/notifications').set(bearer(alice))).body.data;
    expect(notes[0]).toMatchObject({ title: 'New message from TerraVest', link: `/portal/messages?c=${conversationId}` });

    expect((await api().get(`/api/portal/conversations/${conversationId}`).set(bearer(bob))).status).toBe(404);
    expect((await api().post(`/api/portal/conversations/${conversationId}/messages`).set(bearer(bob)).send({ body: 'hi' })).status).toBe(404);

    const thread = await api().get(`/api/portal/conversations/${conversationId}`).set(bearer(alice));
    expect(thread.body.data.messages.map((m: { fromTeam: boolean }) => m.fromTeam)).toEqual([false, true]);
    expect((await api().get('/api/notifications/unread').set(bearer(alice))).body.data.messages).toBe(0);
  });
});

describe('documents', () => {
  const upload = (query: Record<string, string>, body: Buffer, type = 'application/pdf') =>
    api().post('/api/admin/documents').query(query).set(bearer(admin)).set('Content-Type', type).send(body);

  it('rejects files whose content does not match their type', async () => {
    expect((await upload({ name: 'Fake' }, Buffer.from('not a pdf'))).status).toBe(415);
    expect((await upload({ name: 'Script' }, Buffer.from('<script>'), 'text/html')).status).toBe(415);
  });

  it('stores shared documents and lets investors download them, with an audit entry', async () => {
    const res = await upload({ name: 'Q4 Letter', category: 'Report' }, PDF);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ hasFile: true, type: 'PDF', url: '' });

    const notes = (await api().get('/api/notifications').set(bearer(bob))).body.data;
    expect(notes[0]).toMatchObject({ title: 'New document available', message: 'Q4 Letter' });

    const file = await api().get(`/api/portal/documents/${res.body.data.id}/download`).set(bearer(bob)).buffer(true).parse((r, cb) => {
      const chunks: Buffer[] = [];
      r.on('data', (c: Buffer) => chunks.push(c));
      r.on('end', () => cb(null, Buffer.concat(chunks)));
    });
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('application/pdf');
    expect(file.headers['content-disposition']).toContain('Q4 Letter.pdf');
    expect(Buffer.compare(file.body as Buffer, PDF)).toBe(0);

    const doc = await prisma.document.findUniqueOrThrow({ where: { id: res.body.data.id } });
    expect(doc.downloads).toBe(1);
    expect(await prisma.auditLog.count({ where: { action: 'document.download', entityId: doc.id } })).toBe(1);
  });

  it('keeps investor-specific and admin-only documents private', async () => {
    const forAlice = (await upload({ name: 'Alice K-1', category: 'Tax', investorId: aliceInvestorId }, PDF)).body.data;
    const internal = (await upload({ name: 'Board pack', accessLevel: 'ADMIN' }, PDF)).body.data;

    const bobDocs = (await api().get('/api/portal/documents').set(bearer(bob))).body.data.map((d: { name: string }) => d.name);
    expect(bobDocs).toEqual(['Q4 Letter']);
    expect((await api().get(`/api/portal/documents/${forAlice.id}/download`).set(bearer(bob))).status).toBe(404);
    expect((await api().get(`/api/portal/documents/${internal.id}/download`).set(bearer(alice))).status).toBe(404);

    const aliceTax = (await api().get('/api/portal/tax-documents').set(bearer(alice))).body.data;
    expect(aliceTax).toEqual([expect.objectContaining({ name: 'Alice K-1', hasFile: true })]);

    expect((await api().delete(`/api/admin/documents/${forAlice.id}`).set(bearer(admin))).status).toBe(204);
    expect(await prisma.documentBlob.count({ where: { documentId: forAlice.id } })).toBe(0);
  });
});
