// Applies migrations to the test database before the database tests run.
// It always targets TEST_DATABASE_URL, never DATABASE_URL, so a shell that
// points DATABASE_URL at a real database can't be migrated or wiped by accident.
const { execFileSync } = require('child_process');
const path = require('path');

module.exports = () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('Set TEST_DATABASE_URL to a disposable PostgreSQL database. The tests wipe it.');
  if (process.env.DATABASE_URL && process.env.DATABASE_URL !== url) {
    console.warn('\nIgnoring DATABASE_URL: database tests only use TEST_DATABASE_URL.');
  }
  const prisma = path.join(__dirname, '..', '..', 'node_modules', '.bin', process.platform === 'win32' ? 'prisma.cmd' : 'prisma');
  execFileSync(prisma, ['migrate', 'deploy'], {
    cwd: path.join(__dirname, '..', '..'),
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
};
