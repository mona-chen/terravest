import http from 'http';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });
process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/terravest_test';
process.env.JWT_SECRET ??= 'test-access-secret-with-at-least-32-characters';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-with-at-least-32-characters';

// Supertest opens a server per request; pooled keep-alive connections (Node 22
// default) can outlive it and cause intermittent hang-ups. See tests/db/setup.ts.
http.globalAgent = new http.Agent({ keepAlive: false });
