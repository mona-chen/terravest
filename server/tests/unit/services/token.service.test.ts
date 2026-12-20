type Row = { id: string; token: string; userId: string; expiresAt: Date };

const rows: Row[] = [];
const user = { id: '3f1c2a9e-1111-4222-8333-444455556666', email: 'a@example.com', name: 'A', role: 'INVESTOR', status: 'ACTIVE' };

jest.mock('../../../src/config/database', () => ({
  __esModule: true,
  default: {
    refreshToken: {
      create: jest.fn(async ({ data }: { data: Omit<Row, 'id'> }) => {
        const row = { id: String(rows.length + 1), ...data };
        rows.push(row);
        return row;
      }),
      findUnique: jest.fn(async ({ where }: { where: { token: string } }) => {
        const row = rows.find(r => r.token === where.token);
        return row ? { ...row, user } : null;
      }),
      deleteMany: jest.fn(async ({ where }: { where: { id?: string; token?: string; userId?: string; expiresAt?: { lt: Date } } }) => {
        const before = rows.length;
        for (let i = rows.length - 1; i >= 0; i--) {
          const r = rows[i];
          const match = (where.id === undefined || r.id === where.id)
            && (where.token === undefined || r.token === where.token)
            && (where.userId === undefined || r.userId === where.userId)
            && (where.expiresAt === undefined || r.expiresAt < where.expiresAt.lt);
          if (match) rows.splice(i, 1);
        }
        return { count: before - rows.length };
      }),
    },
  },
}));

import { generateTokens, consumeRefreshToken, revokeRefreshToken } from '../../../src/services/token.service';

describe('refresh token service', () => {
  beforeEach(() => {
    rows.length = 0;
    user.status = 'ACTIVE';
  });

  it('does not accept one session token for another session of the same user', async () => {
    const first = await generateTokens(user.id, user.email, 'INVESTOR');
    const second = await generateTokens(user.id, user.email, 'INVESTOR');

    await revokeRefreshToken(first.refreshToken);

    expect(await consumeRefreshToken(first.refreshToken)).toBeNull();
    expect(await consumeRefreshToken(second.refreshToken)).toMatchObject({ id: user.id });
  });

  it('accepts a refresh token only once', async () => {
    const { refreshToken } = await generateTokens(user.id, user.email, 'INVESTOR');

    expect(await consumeRefreshToken(refreshToken)).toMatchObject({ id: user.id });
    expect(await consumeRefreshToken(refreshToken)).toBeNull();
  });

  it('rejects tokens of inactive users', async () => {
    const { refreshToken } = await generateTokens(user.id, user.email, 'INVESTOR');
    user.status = 'INACTIVE';

    expect(await consumeRefreshToken(refreshToken)).toBeNull();
  });

  it('stores a hash, not the token', async () => {
    const { refreshToken } = await generateTokens(user.id, user.email, 'INVESTOR');

    expect(rows[0].token).not.toBe(refreshToken);
    expect(rows[0].token).toMatch(/^[0-9a-f]{64}$/);
  });
});
