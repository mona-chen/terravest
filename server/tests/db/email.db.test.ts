import bcrypt from 'bcryptjs';
import { api, bearer, createAdmin, linkToken, login, outboxFor, password, prisma, registerApprovedInvestor, resetDatabase } from './helpers';
import { processOutbox } from '../../src/services/email.service';

let adminToken: string;

beforeAll(async () => {
  await resetDatabase();
  await createAdmin('ops@admin.test');
  adminToken = (await login('ops@admin.test')).accessToken;
});

afterAll(() => prisma.$disconnect());

describe('registration and email verification', () => {
  it('emails a confirmation link and tells admins only once it is used', async () => {
    const res = await api().post('/api/auth/register').send({ email: 'New@Investor.test', password, name: 'New Investor' });
    expect(res.status).toBe(201);

    const [welcome] = await outboxFor('new@investor.test');
    expect(welcome.subject).toBe('Confirm your email address');
    expect(welcome.html).toContain('/portal/verify-email?token=');
    expect(await prisma.notification.count({ where: { user: { role: 'ADMIN' } } })).toBe(0);

    const token = await linkToken('new@investor.test', 'verify-email');
    expect((await api().post('/api/auth/verify-email').send({ token })).status).toBe(200);
    // Links work once.
    expect((await api().post('/api/auth/verify-email').send({ token })).status).toBe(400);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'new@investor.test' } });
    expect(user.emailVerifiedAt).not.toBeNull();
    expect(await prisma.notification.count({ where: { user: { role: 'ADMIN' }, title: 'New investor registration' } })).toBe(1);
    expect((await outboxFor('ops@admin.test')).some(e => e.subject === 'New investor registration')).toBe(true);
  });

  it('gives the same answer for a taken address and warns its owner instead', async () => {
    const res = await api().post('/api/auth/register').send({ email: 'new@investor.test', password: 'something-else-long', name: 'Impostor' });
    expect(res.status).toBe(201);
    expect(await prisma.user.count({ where: { email: 'new@investor.test' } })).toBe(1);
    const [warning] = await outboxFor('new@investor.test');
    expect(warning.subject).toBe('Someone tried to register with your email');
  });

  it('will not approve an investor who has not confirmed their email', async () => {
    await api().post('/api/auth/register').send({ email: 'unverified@investor.test', password, name: 'Unverified' });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'unverified@investor.test' } });
    const review = await api().post(`/api/admin/users/${user.id}/eligibility-review`).set(bearer(adminToken))
      .send({ decision: 'APPROVED', evidenceReference: 'KYC-FILE-0002', note: '', attested: true });
    expect(review.status).toBe(409);
    expect(review.body.error.code).toBe('EMAIL_NOT_VERIFIED');
  });

  it('emails the applicant when approved or declined', async () => {
    await registerApprovedInvestor('approved@investor.test', adminToken);
    expect((await outboxFor('approved@investor.test')).some(e => e.subject === 'Your account is approved')).toBe(true);

    await api().post('/api/auth/register').send({ email: 'declined@investor.test', password, name: 'Declined' });
    await api().post('/api/auth/verify-email').send({ token: await linkToken('declined@investor.test', 'verify-email') });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'declined@investor.test' } });
    const review = await api().post(`/api/admin/users/${user.id}/eligibility-review`).set(bearer(adminToken))
      .send({ decision: 'REJECTED', evidenceReference: 'KYC-FILE-0003', note: 'Not accredited', attested: true });
    expect(review.status).toBe(200);
    const [email] = await outboxFor('declined@investor.test');
    expect(email.subject).toBe('Your TerraVest account application');
    expect(email.text).not.toContain('Not accredited'); // internal notes stay internal
  });
});

describe('password reset', () => {
  it('resets with a one-time link, ends every session and sends a security notice', async () => {
    const session = await login('approved@investor.test');
    const forgot = await api().post('/api/auth/forgot-password').send({ email: 'approved@investor.test' });
    expect(forgot.status).toBe(200);

    const token = await linkToken('approved@investor.test', 'reset-password');
    const reset = await api().post('/api/auth/reset-password').send({ token, password: 'a-brand-new-password' });
    expect(reset.status).toBe(200);
    expect((await api().post('/api/auth/reset-password').send({ token, password: 'again-another-one' })).status).toBe(400);

    expect((await api().post('/api/auth/refresh').send({ refreshToken: session.refreshToken })).status).toBe(401);
    expect((await api().post('/api/auth/login').send({ email: 'approved@investor.test', password: 'a-brand-new-password' })).status).toBe(200);
    expect((await outboxFor('approved@investor.test'))[0].subject).toBe('Your TerraVest password was changed');
  });

  it('answers the same for unknown addresses and sends nothing', async () => {
    const res = await api().post('/api/auth/forgot-password').send({ email: 'nobody@nowhere.test' });
    expect(res.status).toBe(200);
    expect(await outboxFor('nobody@nowhere.test')).toHaveLength(0);
  });

  it('caps reset emails per address', async () => {
    await prisma.userToken.deleteMany({});
    for (let i = 0; i < 5; i++) await api().post('/api/auth/forgot-password').send({ email: 'new@investor.test' });
    const resets = (await outboxFor('new@investor.test')).filter(e => e.subject === 'Reset your TerraVest password');
    expect(resets).toHaveLength(3);
  });

  it('rejects an expired link', async () => {
    await prisma.userToken.deleteMany({});
    await api().post('/api/auth/forgot-password').send({ email: 'new@investor.test' });
    const token = await linkToken('new@investor.test', 'reset-password');
    await prisma.userToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await api().post('/api/auth/reset-password').send({ token, password: 'whatever-long-enough' })).status).toBe(400);
  });
});

describe('notification emails', () => {
  it('respects the email preference', async () => {
    // The reset test above changed this password; put the shared test password back.
    const { id: userId } = await prisma.user.update({ where: { email: 'approved@investor.test' }, data: { password: await bcrypt.hash(password, 4) } });
    const session = await login('approved@investor.test');
    const off = await api().patch('/api/auth/me').set(bearer(session.accessToken)).send({ emailNotifications: false });
    expect(off.status).toBe(200);
    expect(off.body.data.user.emailNotifications).toBe(false);

    const before = (await outboxFor('approved@investor.test')).length;
    const conversation = await api().post('/api/admin/conversations').set(bearer(adminToken))
      .send({ investorId: userId, subject: 'Quarterly update', body: 'Hello' });
    expect(conversation.status).toBe(201);
    expect(await outboxFor('approved@investor.test')).toHaveLength(before);
    expect(await prisma.notification.count({ where: { userId, title: 'New message from TerraVest' } })).toBe(1);

    expect((await api().patch('/api/auth/me').set(bearer(session.accessToken)).send({ avatar: 'https://tracker.example/x.png' })).status).toBe(400);
  });

  it('emails only the first unread message in a thread', async () => {
    const user = await prisma.user.update({ where: { email: 'approved@investor.test' }, data: { emailNotifications: true } });
    const conversation = await api().post('/api/admin/conversations').set(bearer(adminToken))
      .send({ investorId: user.id, subject: 'Busy thread', body: 'One' });
    const id = conversation.body.data.id;
    await api().post(`/api/admin/conversations/${id}/messages`).set(bearer(adminToken)).send({ body: 'Two' });
    await api().post(`/api/admin/conversations/${id}/messages`).set(bearer(adminToken)).send({ body: 'Three' });
    const emails = (await outboxFor('approved@investor.test')).filter(e => e.text.includes('Busy thread'));
    expect(emails).toHaveLength(1);
    // Message bodies are never emailed.
    expect(emails[0].text).not.toContain('One');
  });
});

describe('outbox delivery', () => {
  it('sends, retries with backoff and gives up after the last attempt', async () => {
    await prisma.emailOutbox.deleteMany({});
    await prisma.emailOutbox.create({ data: { to: 'ok@x.test', subject: 'a', text: 'a', html: 'a' } });
    await prisma.emailOutbox.create({ data: { to: 'bad@x.test', subject: 'b', text: 'b', html: 'b' } });
    const sender = async (email: { to: string }) => { if (email.to === 'bad@x.test') throw new Error('mailbox unavailable'); };

    expect(await processOutbox(sender)).toEqual({ sent: 1, failed: 1 });
    const bad = await prisma.emailOutbox.findFirstOrThrow({ where: { to: 'bad@x.test' } });
    expect(bad.status).toBe('PENDING');
    expect(bad.attempts).toBe(1);
    expect(bad.nextAttemptAt.getTime()).toBeGreaterThan(Date.now());

    // Not due yet: nothing happens.
    expect(await processOutbox(sender)).toEqual({ sent: 0, failed: 0 });

    for (let i = 0; i < 5; i++) {
      await prisma.emailOutbox.update({ where: { id: bad.id }, data: { nextAttemptAt: new Date(Date.now() - 1000) } });
      await processOutbox(sender);
    }
    const final = await prisma.emailOutbox.findUniqueOrThrow({ where: { id: bad.id } });
    expect(final.status).toBe('FAILED');
    expect(final.attempts).toBe(6);
    expect(final.lastError).toBe('mailbox unavailable');
    expect((await prisma.emailOutbox.findFirstOrThrow({ where: { to: 'ok@x.test' } })).status).toBe('SENT');
  });
});
