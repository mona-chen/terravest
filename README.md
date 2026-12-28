# TerraVest

React/Vite public site and investor/admin portal backed by Express, Prisma, and PostgreSQL.

**Release status: not yet approved for real investors or real money.** The portal workflows (registration, eligibility review, opportunities, funding, holdings, capital calls, documents, messages, email) are built and tested. Before launch:

- The firm must confirm or remove the public site's figures, testimonials and news: see [CONTENT_TO_VERIFY.md](CONTENT_TO_VERIFY.md).
- Configure email (below) and send a test message from the deployed server.
- Identity, eligibility and sanctions checks happen outside the portal; the team records the outcome when approving an investor.

[PRODUCTION_READINESS_REVIEW.md](PRODUCTION_READINESS_REVIEW.md) is the original review that this work responds to.

## Local development

Install dependencies in the root and `server` directories with `npm ci`. Provide `DATABASE_URL`, `JWT_SECRET`, and `JWT_REFRESH_SECRET` to the server. The JWT secrets must each have at least 32 characters. Run committed migrations with `npx prisma migrate deploy` from `server`. Start the API with `npm run dev` from `server` and the frontend with `npm run dev` from the root.

The seed script creates public demo credentials and sample financial data. Use it only on a disposable development database. It refuses to run with `NODE_ENV=production`.

## Docker Compose staging setup

Set `POSTGRES_PASSWORD`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `ALLOWED_ORIGINS` in an untracked environment file or shell before `docker compose up --build`. Use a URL-safe database password because Compose places it in `DATABASE_URL`. The app is served on port 8080 by default. Configure TLS at the external gateway, and set `TRUST_PROXY_HOPS` to 1 plus the number of proxies in front of the container (2 on Railway) so rate limits apply per client. After upgrading, the refresh-token migration signs every user out once. The startup script applies committed Prisma migrations and fails on migration errors. `/health` checks the API and database.

### First administrators

There is no public way to become an administrator. Create at least two, because payment settings must be published by a different administrator than the one who drafted them. In the running container:

```bash
ADMIN_EMAIL=name@your-domain.com ADMIN_NAME="Full Name" ADMIN_PASSWORD='16 or more characters' node dist/scripts/create-admin.js
```

Locally, use `npm run admin:create` from `server` with the same variables.

### Email

The portal emails people for registration confirmation, password resets and security notices, and for every event that needs someone's attention: approvals, investment request updates, capital calls, payments, new documents and messages. Each email is written to the `EmailOutbox` table in the same transaction as the change it describes, then a worker in the API process sends it, retrying with backoff (1 min, 5 min, 30 min, 2 h, 6 h) before marking it `FAILED`.

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `EMAIL_FROM` from your mail server's details (see `.env.example`; `SMTP_URL` works too). Mail is only sent over an encrypted connection unless `SMTP_REQUIRE_TLS=false`. The sender's domain needs SPF and DKIM records for that server or emails land in spam. Set `APP_URL` to the public site address so links in emails work. Without SMTP settings, development writes emails to the API log and production keeps them queued until they are set.

Before go-live, check the settings by sending one test email from the running container (Railway: open a shell on the service):

```bash
node dist/scripts/email-test.js you@your-domain.com
```

Locally: `cd server && npm run email:test -- you@your-domain.com`. It reports whether it could connect, sign in and send, with a hint when it can't. To see stuck emails: `SELECT "to", subject, attempts, "lastError" FROM "EmailOutbox" WHERE status <> 'SENT';`

Users can turn off notification emails in Account settings. Security emails (confirmation, password reset, password changed) are always sent.

Do not point this stack at an investor database until the release blockers in the review are resolved and the migration and backup/restore process have been exercised on staging.

## Checks

- Root: `npm run build`, `npm run lint` (covers the frontend and the server)
- Server: `npm run build`, `npm test` (unit tests with a mocked database)
- Server, against a real PostgreSQL: `TEST_DATABASE_URL=postgresql://… npm run test:db`. This **wipes** that database, and it migrates and uses only `TEST_DATABASE_URL`, never `DATABASE_URL`.
- Both packages: `npm audit --omit=dev`

The Playwright suite in `e2e/` (about 150 tests) was written for the earlier portal screens. Many of those screens have since been rebuilt, so expect failures until it is updated. It is not run in CI. It needs the seeded demo accounts, the frontend, the API and Playwright Chromium.
