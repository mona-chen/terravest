import http from 'http';

if (!process.env.TEST_DATABASE_URL) {
  throw new Error('Set TEST_DATABASE_URL to a disposable PostgreSQL database. The tests wipe it.');
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'test-access-secret-with-at-least-32-characters';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-with-at-least-32-characters';

// Node 22 keeps HTTP connections alive by default. Supertest starts and stops a
// server for every request, so a pooled connection can outlive its server and be
// reused when the OS hands the port to the next one: requests then hang up or hit
// the wrong instance. Fresh connections keep these tests deterministic.
http.globalAgent = new http.Agent({ keepAlive: false });
