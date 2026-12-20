// Tests that run against a real PostgreSQL database (see tests/db).
const base = require('./jest.config');

module.exports = {
  ...base,
  // Leaves out <rootDir>/__mocks__, so these tests talk to the real Prisma client.
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: ['<rootDir>/tests/db/**/*.db.test.ts'],
  testPathIgnorePatterns: ['/node_modules/'],
  setupFiles: ['<rootDir>/tests/db/setup.ts'],
  globalSetup: '<rootDir>/tests/db/globalSetup.js',
};
