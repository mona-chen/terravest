# TerraVest production readiness review

Reviewed 2026-10-08. Scope: public site, investor portal, admin portal, Express API, Prisma schema and migrations, Docker deployment, dependency audit, and existing automated checks.

## Decision

**NO-GO for accepting investors or recording real money.** The application builds and the basic manual request and capital-call recording workflow exists, but a build pass is not evidence that the financial, identity, document, and operational controls work end to end. Do not seed demo data into a production database.

A limited internal staging rollout with synthetic data is appropriate. The migration and automated browser journey now pass against a disposable local PostgreSQL 18 database; staff still need to rehearse the operating procedure.

## What was fixed in this review

- New registrations are pending until an admin activates the account. Inactive and pending users cannot log in or refresh tokens. Protected admin and investor routes check the live database instead of trusting a stale token role.
- Admin user and analytics responses no longer include password hashes. Investor-specific documents are excluded from other investors' document, tax-document, and report listings even if marked `ALL`.
- Investor investment requests are persisted, amount-checked, and shown with their status. Admins can mark them contacted or declined, or record cleared funds with a unique payment reference, verifier, and time. The UI no longer claims that a click invests funds.
- Admins can create capital calls and record a cleared payment reference. The investor payment modal no longer displays invented bank details.
- The fake completed KYC records were removed; the portal now says that verification is pending and handled manually.
- Removed demo login credentials and inactive controls from the login screen. Investor dashboard, company detail, and report screens now show recorded holdings instead of static performance charts. Reduced auth rate limit. Replaced hardcoded compose credentials. Startup now runs committed migrations only and no longer uses `db push --accept-data-loss`. The reverse proxy health check now tests backend and database readiness.
- Updated runtime dependency lockfiles. `npm audit --omit=dev` reported zero known advisories for both root and server dependencies at review time.
- Added a reusable vector TerraVest logo across the public navigation, portal, and authentication screens. Fixed registration losing its success message when the auth provider remounted the route. Moved the auth rate limiter off `/auth/me` so normal page reloads do not exhaust login attempts.

## Release blockers

### P0 — financial and identity integrity

1. **No real KYC/AML or eligibility process in software.** The new approval gate is a staff decision, but the application stores no identity evidence, review decision, reviewer, expiry, or audit trail. It does not enforce completed KYC before an admin records funds. Staff must define and verify the process and applicable requirements before investor onboarding.
2. **Manual payment recording is a tracking aid, not a ledger.** There is no immutable payment journal, bank statement import, dual approval, reconciliation report, reversals, refunds, partial payments, receipt generation, settlement currency, or exchange-rate handling. A single admin can mark funds verified from a typed reference. Investment requests marked `FUNDED` do not create holdings or update opportunity raised amounts. They must not be presented as allocated investments.
3. **Portfolio values and reporting are not tied to payment and allocation events.** Investor and admin summary screens now use recorded holdings, but those holdings are not created from confirmed payments and have no controlled valuation or transaction history. The displayed value is a snapshot, not a statement of entitlement or reconciled AUM. Other public pages still contain static example figures.
4. **Document delivery is not private end to end.** Listing access was corrected, but document URLs are stored as arbitrary strings and opened directly. There is no private object storage, signed download, upload validation, malware scan, retention policy, or access audit. Seed tax files point to `example.com` and must never be used with real investors.
5. **Public investor-facing claims are unverified in code.** The landing page and supporting pages include fixed AUM, IRR, deployed-capital, sustainability and geographic figures, testimonials, named case studies, awards, news, and team assertions. Obtain approved source evidence and permission for every claim, or remove the unsupported content before publication. The opportunity list also needs reviewed offering terms and risk disclosures.
6. **Required public policies and organizational facts are missing or unverified.** Privacy, terms, and cookie links previously led to the home page because those routes do not exist; the links have been removed until approved policy text is supplied. The displayed address, phone number, and contact email also need confirmation before publication.

### P1 — core workflow completeness

7. **Admin lifecycle screens remain read-only.** Nonfunctional creation/edit/export buttons were removed from the opportunity and portfolio views. There is still no approved UI for offering creation, allocation, valuation updates, or secure document publishing. Admin documents and analytics routes remain absent. Staff cannot operate the full lifecycle from the UI.
8. **Investor communication is incomplete.** The public contact and newsletter forms were disabled after review because they did not send or save data to a service. The investor inbox is read-only and the self-message route was removed; the admin portal lacks a real inbox. Password reset has no working route. No transactional email notifies staff of new registrations, requests, capital calls, or payment changes.
9. **Settings and notification actions are not persistent.** The settings screen now exposes only password change, but the unused settings API still returns defaults and echoes updates without saving. Read-all/delete notification and message-read actions only change local React state. MFA and notification preference management still need implementation.
10. **Account security is incomplete.** No email ownership verification, password reset, MFA, account activation audit, token revocation on admin deactivation, or session inventory. Access and refresh tokens are stored in localStorage. Role/status is checked on protected API routes, but a stolen token remains usable until expiry for endpoints guarded only by `requireAuth`.
11. **API input and financial data validation are uneven.** Admin company/document endpoints accept raw request bodies. Amounts and statuses on older flows lack consistent validation. Currency is implicit USD. Decimal calculations often convert to JavaScript `number`, which is unsuitable as a financial system of record.

### P1 — deployment and operations

12. **Production-like database recovery remains untested.** All three committed migrations now apply to a fresh local PostgreSQL 18 database. The enum change had to be split into two migrations after the first real run failed. Before rollout, apply them to a restored production-like database, verify schema and data, and test backup/restore and rollback. Never run the demo seed in production.
13. **A browser journey passes, but its data is synthetic.** The real API and PostgreSQL-backed browser test covers registration, pending login denial, admin activation, investor login, investment request, contacted/funded review, capital-call creation, and manual paid confirmation across reloads. It uses seeded demo admin credentials and synthetic opportunities; it does not validate bank reconciliation or real investor operations.
14. **No documented production operations.** Need TLS termination, environment-specific allowed origins, secret rotation, database backups, monitoring/alerts, error reporting, incident response, access reviews, staff procedures, data retention, and a release/rollback runbook.
15. **Full dependency audit and lint still fail.** Production dependency audits now report zero known advisories, but development dependencies still have advisories. Root lint reports many existing errors. These are quality gates to resolve or deliberately scope before a repeatable release pipeline is set.

## Manual payment operating procedure for staging

1. Investor registers. Admin verifies the person through an approved offline process, then activates the account.
2. Investor submits an opportunity request. It remains `PENDING`; no payment or allocation is implied.
3. Staff reviews eligibility and offering terms, contacts the investor through a verified channel, then marks the request `CONTACTED`.
4. Staff sends payment instructions only through the organization's verified process. The portal intentionally displays no bank account number.
5. After the bank confirms cleared funds, staff matches investor, amount, currency, and unique bank reference. Admin records the reference and marks the request `FUNDED`, or marks a capital call `PAID`. These are manual records only.
6. Finance separately reconciles the bank statement and allocation register. Until a controlled allocation and ledger are implemented, do not treat the portal portfolio dashboard as a statement of the investor's entitlement.

## Verification performed

- Frontend `npm run build`: passed.
- Backend `npm run build`: passed.
- Backend `npm test -- --runInBand`: 25 tests passed, including request minimum, pending state, contact-before-funded, and document query guard. Tests mock Prisma; they do not exercise Postgres.
- Prisma schema validation: passed with a test `DATABASE_URL` value.
- Docker Compose configuration validation: passed with temporary test environment values. No container was launched because the Docker daemon was unavailable.
- `npm audit --omit=dev`: zero reported advisories in both packages after lockfile updates. This is point-in-time and not a substitute for future scans.
- Frontend Chromium Playwright run: 33 tests passed, including seven authentication checks and the PostgreSQL-backed onboarding/payment journey. Desktop and mobile screenshots of the login and home pages produced no browser exceptions. A mobile hero overlap and duplicate desktop About navigation item found during visual review were corrected.
- Local PostgreSQL 18 migration deploy: all three migrations applied cleanly to a fresh isolated database. The initial combined enum migration failed and was corrected before this successful run.
- Browser E2E against the real API and isolated database: onboarding, admin approval, investment request, funding record, capital call, and payment record passed across page reloads. An auth form remount and an overly broad auth rate limit were found and fixed. The public suite includes this test.

## Go-live acceptance criteria

A release candidate is ready for another review when: (a) all P0 items have documented owners and working controls; (b) all visible actions either work or are removed; (c) public claims and offering disclosures are approved; (d) the manual payment process produces an auditable reconciliation and allocated holdings; (e) a production-like database migration, backup/restore, and browser journey pass; and (f) staff can follow a written onboarding, incident, and reconciliation runbook without relying on developer intervention.
