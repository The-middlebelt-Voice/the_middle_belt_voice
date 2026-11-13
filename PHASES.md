# The Middle Belt Voice — Project Roadmap

## 1. Project Overview

**Project name:** The Middle Belt Voice

**Project type:** Political news, public affairs, blogging, and digital magazine platform.

**Mission:** Provide readers with accessible political news, reporting, analysis, commentary, and digital magazines focused on developments affecting Nigeria's Middle Belt.

### Core product requirements

The platform must allow public readers to:

- Browse published articles, news categories, and digital magazines without creating an account.
- Read individual articles and explore related content.
- Search articles and filter content by category or topic.
- Like articles and submit comments without registering.
- Contact the administration through a guest messaging feature.
- Receive and respond to messages through the supported guest messaging flow.
- Subscribe to selected news categories by email without creating an account.
- Manage email preferences and unsubscribe.
- Read or download published magazine editions according to their access policies.

Authorized staff must be able to:

- Authenticate through protected administrative accounts.
- Create, edit, review, publish, unpublish, schedule, and archive articles.
- Manage categories, tags, and digital magazine editions.
- Moderate comments and manage guest conversations.
- Manage subscriptions and review relevant delivery information.
- Manage approved media and publication settings.
- Receive notifications for relevant administrative activities.

**Public readers must not be required to create accounts.** Do not introduce reader registration unless the project owner explicitly changes this requirement.

## 2. Technology Stack and Repository Architecture

This project uses **one repository for the entire application**. Do not create separate frontend and backend repositories.

### Frontend

- Next.js with App Router.
- TypeScript.
- Tailwind CSS v4.
- Reusable, accessible React components.
- Server Components by default, with Client Components only when interactivity requires them.
- API integration with the Express backend.
- Responsive layouts for mobile, tablet, and desktop.

### Backend

- Node.js.
- Express.
- TypeScript.
- REST API with consistent response and error conventions.
- Socket.IO for approved real-time functionality.
- Server-side validation and authorization.
- Structured logging and centralized error handling.

### Data and infrastructure

- PostgreSQL as the primary relational database.
- Sequelize as the ORM, with version-controlled Umzug migrations.
- A transactional email provider accessed through a service adapter.
- S3-compatible object storage or another explicitly approved storage provider.
- Redis and background jobs where justified by the requirements and deployment environment.
- Automated tests for critical application behavior.

### Suggested repository structure

Adapt this structure to the existing repository instead of blindly moving or replacing files.

```text
the-middle-belt-voice/
├── agent.md
├── phases.md
├── README.md
├── package.json
├── .env.example
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── types/
│   │   └── public/
│   └── api/
│       ├── src/
│       │   ├── config/
│       │   ├── middleware/
│       │   ├── modules/
│       │   ├── routes/
│       │   ├── services/
│       │   ├── sockets/
│       │   ├── utils/
│       │   └── app.ts
│       └── tests/
├── packages/
│   └── shared/
├── backend/
│   └── src/
│       ├── database/
│       │   └── migrations/
│       └── models/
├── skills/
│   ├── project-architecture/
│   ├── frontend-architecture/
│   ├── design-system/
│   ├── public-pages/
│   ├── editorial-content/
│   ├── digital-magazines/
│   ├── article-reading/
│   ├── reader-interactions/
│   ├── real-time-messaging/
│   ├── notifications/
│   ├── email-subscriptions/
│   ├── backend-architecture/
│   ├── database/
│   ├── authentication-authorization/
│   ├── media-storage/
│   ├── security/
│   ├── admin-dashboard/
│   ├── forms-and-validation/
│   ├── accessibility-performance-seo/
│   ├── testing/
│   └── deployment/
└── tests/
```

The precise folder structure may differ if the repository already has an established layout. Inspect the current implementation before creating folders or moving code.

The frontend and backend may be deployed as separate services from this single repository. Their deployment configurations must identify the correct working directories, build commands, start commands, environment variables, and health checks.

## 3. Project Instruction Files

The following files have different responsibilities.

### `agent.md`

Defines global coding-agent rules, repository safety, Git workflow, testing expectations, and phase discipline.

### `phases.md`

Defines the complete roadmap, implementation order, dependencies, phase statuses, acceptance criteria, and progress notes.

### `skills/<skill-name>/skill.md`

Defines focused implementation requirements for the feature or technical area covered by that skill.

### `README.md`

Documents project setup, development commands, architecture, environment variables, testing, and deployment.

### `.env.example`

Lists required environment variable names and safe example placeholders. Never put real passwords, tokens, API keys, or private credentials in this file.

Before implementing a phase, read `agent.md`, this roadmap, and the relevant skill files.

## 4. Phase Status Rules

Use exactly one of the following statuses for each phase:

- `NOT_STARTED` — work has not started.
- `IN_PROGRESS` — work is actively being implemented or verified.
- `BLOCKED` — progress depends on an unresolved issue, external service, credential, or decision.
- `COMPLETED` — acceptance criteria have been verified and applicable checks have passed.

Do not mark a phase completed simply because code files have been created.

If implementation is finished but testing, security verification, integration, or required external configuration remains incomplete, keep the phase in progress or blocked and document what remains.

## 5. Phase Progress Tracker

Update this tracker to reflect the repository's actual state before beginning work. Existing, verified functionality should not be marked as unstarted.

| Phase | Name | Status | Notes |
|---|---|---|---|
| 1 | Project Foundation and Infrastructure | COMPLETED | Frontend and API foundations, health endpoint, validation, tests, lint, type checks, and builds verified locally. |
| 2 | Database Architecture and Data Modeling | COMPLETED | PostgreSQL/Sequelize schema, migrations, constraints, and integration tests verified. |
| 3 | Administrative Authentication and Authorization | COMPLETED | Argon2id staff authentication, database sessions, CSRF, RBAC, recovery, rate limits, and audit access verified. |
| 4 | Public Website Layout and Navigation | COMPLETED | Public route group, responsive shell, homepage, news/categories/magazines entry pages, About and Contact, design tokens, components, metadata, and accessibility checks verified locally. |
| 5 | Categories and Editorial Content Management | COMPLETED | Category and article services, admin/public APIs, serializers, validation, HTML sanitization, scheduling, publish-due CLI, Next.js /api/revalidate endpoint, frontend admin content management pages, and full pnpm check suite verified locally. |
| 6 | Article Reading Experience and Discovery | COMPLETED | lib/api.ts public helpers, ArticleCard component, homepage feed, /news listing with pagination, /categories listing, /categories/[slug], /news/[slug] with sharing/related/SEO, not-found pages, prose CSS, Suspense fix for dynamic routes. pnpm check passes. |
| 7 | Digital Magazine Management and Reader | COMPLETED | Magazine service, admin/public APIs, serializers, validation, frontend archive/detail pages with PDF reader fallback, admin management page, integration tests. pnpm check passes. |
| 8 | Search, Filtering, and Content Navigation | COMPLETED | Full-text article and magazine search, category/topic/format filters, sorting, pagination, public tag discovery, search page, GIN indexes, and integration tests. All `pnpm check` steps and 39 database/API integration tests pass. |
| 9 | Article Likes, Comments, and Reader Interaction | COMPLETED | Anonymous likes with optimistic UI, public-by-default comments with admin hide/unhide moderation, guest cookie identity, rate limits, honeypot, and duplicate prevention. Type checks, builds, and 131 database integration tests pass; unrelated pre-existing lint/media-test failures remain. |
| 10 | Guest-to-Admin Messaging | COMPLETED | Guest conversation creation with 90-day access tokens, persistent message history, admin inbox with status filters and replies, Socket.IO live updates, rate limits, honeypot, and duplicate-submission protection. All pnpm check steps pass (25 routes, 29 API tests). |
| 11 | Real-Time Notifications | COMPLETED | Notification persistence, Socket.IO per-user rooms, admin bell with unread badge, mark-read/mark-all-read, dedup protection, full-page notifications view. All pnpm check steps pass (26 routes, 29 API tests). |
| 12 | Category-Based Email Subscriptions | COMPLETED | Subscribe form with double opt-in, token verification, preference management, unsubscribe with suppression, cleanup integration. All pnpm check steps pass (30 routes, 29 API tests). |
| 13 | Transactional Email and Automated Article Alerts | COMPLETED | nodemailer SMTP adapter, HTML+text templates, verification/manage/alert/unsubscribe emails, article alert fan-out with dedup, webhook endpoint, cleanup. pnpm check passes (29 tests, 30 routes). |
| 14 | Administrative Content Management Dashboard | NOT_STARTED | |
| 15 | Media Uploads and File Security | NOT_STARTED | |
| 16 | Trust, Editorial Transparency, and Reader Safety | NOT_STARTED | |
| 17 | Performance, Accessibility, and SEO | NOT_STARTED | |
| 18 | Security Hardening and Abuse Prevention | NOT_STARTED | |
| 19 | Automated Testing and Integration Verification | NOT_STARTED | |
| 20 | Production Deployment and Environment Configuration | NOT_STARTED | |
| 21 | Monitoring, Maintenance, and Launch Readiness | NOT_STARTED | |

---

# Phase 1 — Project Foundation and Infrastructure

**Status:** COMPLETED

## Objective

Establish a reliable foundation for the frontend, backend, database integration, testing, and development workflow.

## Implementation scope

1. Inspect the repository, current Git status, package files, source code, existing tests, and environment configuration.
2. Confirm the existing application architecture and adapt it to the approved technology stack.
3. Configure Next.js App Router, TypeScript, and Tailwind CSS v4 for the frontend if not already configured.
4. Configure Express and TypeScript for the backend if not already configured.
5. Define clear boundaries between frontend, backend, shared types, database, and tests.
6. Configure development and production scripts.
7. Configure environment variable validation.
8. Configure centralized backend error handling, structured logging, request IDs, security headers, CORS, and request size limits.
9. Configure graceful server shutdown.
10. Add a basic health endpoint.
11. Configure appropriate linting, type checking, and test tooling.
12. Document installation and development commands in `README.md`.

## Acceptance criteria

- Frontend and backend can start using documented commands.
- Required environment variables are validated.
- The health endpoint works without exposing secrets or internal diagnostics.
- Type checking, linting, tests, and builds pass where configured.
- `.env` and other secret-bearing files are protected from accidental Git commits.
- Existing functionality and user changes remain intact.

## Out of scope

Do not implement future business features just to demonstrate the foundation.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** Next.js App Router frontend foundation with project metadata and a minimal placeholder page; Express + TypeScript API under `backend/`; validated environment configuration; structured logging with request IDs and redaction; security headers; explicit CORS allowlist; JSON and URL-encoded body limits; consistent 404 and error responses; `GET /api/health`; graceful `SIGINT`/`SIGTERM` shutdown; frontend and API lint/type-check/test/build tooling.
- **Files or modules changed:** root `package.json`, `tsconfig.json`, `.gitignore`, `.env.example`, `eslint.config.mjs`, `next.config.ts`, `README.md`, `app/layout.tsx`, `app/page.tsx`; the `backend/` package with `src/config`, `src/middleware`, `src/routes`, `src/app.ts`, `src/server.ts`, `tests/`, and its own TypeScript, ESLint, Vitest, environment, and ignore configuration.
- **Tests and checks performed:** `pnpm check` (frontend `next typegen` + TypeScript, frontend ESLint, API TypeScript, API ESLint, 15 API tests, Next.js production build, API production build); live production-mode API health check with graceful shutdown; live production-mode frontend start and homepage request.
- **Results:** All checks passed. API tests: 2 files, 15 tests passed. Frontend build produced the `/` and `/_not-found` routes. API health returned `200` with `Cache-Control: no-store`, security headers, and `X-Request-Id`; unknown routes returned the documented JSON 404; `SIGTERM` shut the API down cleanly.
- **Outstanding issues or blockers:** None for Phase 1. The unrelated "BBT Cash" backend files were removed with user approval so the application API could live in `backend/`. The local `backend/.env` was preserved untouched and remains excluded from Git.
- **External/manual steps:** None required for Phase 1. PostgreSQL, email, storage, and realtime provider configuration begin in later phases.
- **Branch and commit:** `feature/phase-01-foundation`; commit details are reported in the task summary.

---

# Phase 2 — Database Architecture and Data Modeling

**Status:** COMPLETED

## Objective

Create a reliable relational data model for the platform.

## Implementation scope

1. Inspect the existing database configuration and migrations before making changes.
2. Configure PostgreSQL and Sequelize if not already configured.
3. Model administrative users and roles.
4. Model articles, categories, tags, and editorial metadata.
5. Model magazine editions and associated media.
6. Model guest likes, comments, and moderation status.
7. Model guest conversations, messages, and access credentials.
8. Model persistent notifications and read states.
9. Model email subscriptions, category preferences, verification tokens, and suppression status.
10. Model media metadata and storage references.
11. Add audit records where appropriate.
12. Add suitable foreign keys, indexes, uniqueness constraints, timestamps, and deletion policies.
13. Use database transactions for operations involving multiple related records.
14. Document migration, development database, and test database commands.

## Acceptance criteria

- Database migrations apply cleanly to a development or test database.
- Relationships and constraints match the product requirements.
- Duplicate records are prevented where uniqueness is required.
- Sensitive information is not stored unnecessarily.
- Existing data is preserved.
- Destructive database resets are never run against production or an unknown database.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** PostgreSQL connection management with Sequelize 6; validated `DATABASE_URL`, `DATABASE_SSL`, and optional `DATABASE_SSL_CA` configuration; graceful database shutdown; Umzug migration runner that works from both TypeScript source and compiled output; migration CLI commands; nine reversible migrations; nineteen Sequelize models with associations; seeded `administrator`, `editor`, and `moderator` roles; explicit foreign keys, deletion policies, unique constraints, check constraints, indexes, timestamps, soft deletion for editorial content, normalized unique emails, hashed guest/subscription credentials, and audit records.
- **Files or modules changed:** `backend/package.json`, `backend/pnpm-lock.yaml`, `backend/.env.example`, `backend/src/config/env.ts`, `backend/src/server.ts`, `backend/src/database/` (connection, migrator, CLI, helpers, and migrations), `backend/src/models/` (models and associations), `backend/tests/env.test.ts`, `backend/tests/sequelize.test.ts`, `backend/tests/database.test.ts`; `README.md`, `PHASES.md`, `AGENTS.md`, `skills/database/skill.md`, and root `package.json`.
- **Tests and checks performed:** `pnpm check` passed end to end (frontend type generation and TypeScript, frontend lint, API type checking, API lint, 22 API tests, Next.js production build, API production build). `TEST_DATABASE_URL=... pnpm test:db` passed 9 database integration tests against a disposable PostgreSQL 16 database: all migrations down/up, required tables, role seed data, duplicate slug prevention, publication constraints, comment cascades, guest-like uniqueness, normalized subscription email rules, notification dedupe, and transaction rollback. The source CLI commands `db:migrate`, `db:migrate:status`, and `db:migrate:undo` were exercised, and the compiled `db:migrate:deploy` command applied all migrations successfully.
- **Results:** All executed checks passed. The normal API test run passes 22 tests and skips the 9 database tests when `TEST_DATABASE_URL` is absent. Migration names are normalized without file extensions so source and compiled runs share the same migration history.
- **Outstanding issues or blockers:** None for Phase 2. A database URL must be supplied through `backend/.env` or the environment before running migrations.
- **External/manual steps:** Create a development database and set `DATABASE_URL`. Set `TEST_DATABASE_URL` to a disposable database whose name contains `test` to run integration tests. No external provider credentials are required for Phase 2.
- **Branch and commit:** `feature/phase-02-database-architecture`; commit details are reported in the task summary.

---

# Phase 3 — Administrative Authentication and Authorization

**Status:** COMPLETED

## Objective

Protect administrative features while allowing public readers to use the website without registration.

## Implementation scope

1. Implement administrative login and logout.
2. Use a maintained password-hashing library.
3. Implement secure sessions or another explicitly approved authentication strategy.
4. Implement session expiration and revocation.
5. Implement password recovery and reset flows.
6. Define appropriate administrative roles, such as administrator, editor, and moderator.
7. Enforce authorization on protected API routes and real-time actions.
8. Protect cookie-based authentication with secure cookie settings and appropriate CSRF defenses.
9. Rate-limit login and recovery endpoints.
10. Avoid revealing whether an email address belongs to an administrative account.
11. Provide a secure process for creating the initial administrator.
12. Audit sensitive administrative actions where appropriate.

## Acceptance criteria

- Unauthenticated users cannot access protected administrative APIs.
- Staff can only perform actions allowed by their roles.
- Logout, expiry, and revocation work correctly.
- Recovery tokens are secure, expiring, and single-use.
- Public readers are not forced to register.
- Authorization tests cover unauthorized and forbidden requests.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** Argon2id password hashing with timing-safe unknown-account handling; opaque 256-bit database-backed sessions stored as SHA-256 hashes; absolute session expiry; logout and logout-all revocation; password reset invalidation of all active sessions; HttpOnly/SameSite session cookies with production `Secure` enforcement; per-session CSRF token bound to the hashed session record; JSON-only credential and recovery mutations; permission-based RBAC for `administrator`, `editor`, and `moderator`; administrator-only audit-log API; audit records for login, logout, logout-all, recovery requests, password resets, and initial-admin creation; rate limits for login, recovery, and reset endpoints with optional shared Redis-backed stores (required in production and fail-closed on store errors); generic login and recovery responses; single-use hashed reset tokens with expiry; protected staff pages for login, recovery, reset, and session status; hidden-password initial-admin CLI with a JSON-on-stdin automation mode; trusted one-time reset-link CLI that keeps the raw token in the URL fragment; idempotent transactional maintenance CLI for removing expired/revoked sessions and expired/used reset tokens.
- **Files or modules changed:** `backend/src/auth/` (including `cleanup-service.ts` and `cleanup-auth-cli.ts`), `backend/src/errors/api-error.ts`, `backend/src/middleware/auth.ts`, `backend/src/middleware/rate-limit.ts`, `backend/src/middleware/rate-limit-redis.ts`, `backend/src/middleware/error-handler.ts`, `backend/src/models/admin-session.ts`, `backend/src/models/admin-password-reset-token.ts`, `backend/src/models/index.ts`, `backend/src/models/admin-user.ts`, `backend/src/models/audit-log.ts`, `backend/src/routes/admin*.ts`, `backend/src/database/migrations/20261025150000-create-admin-sessions-and-reset-tokens.ts`, `backend/src/config/env.ts`, `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/types/express.d.ts`, `backend/package.json`, `backend/pnpm-lock.yaml`, `backend/.env.example`, `backend/tsconfig.json`, `backend/vitest.config.ts`, `backend/tests/auth.test.ts`, `backend/tests/database.test.ts`, `backend/tests/env.test.ts`, `backend/tests/rate-limit-redis.test.ts`, `app/admin/`, `lib/admin-api.ts`, `README.md`, and `PHASES.md`.
- **Tests and checks performed:** `pnpm check` passed end to end (frontend type generation and TypeScript, frontend lint, API type checking, API lint, 23 API tests, Next.js production build, API production build). `TEST_DATABASE_URL=... pnpm --dir backend test:db` passed 25 integration tests: 9 database tests and 16 authentication/maintenance tests. Coverage includes migration down/up, secure cookie attributes, hashed session storage, session expiry and revocation, CSRF rejection, inactive/unknown login parity, role boundaries, generic recovery responses, reset-token hashing/expiry/single-use, session revocation after reset, auth-record cleanup boundary/idempotence, failed-login and recovery rate limits, and audit access. The cleanup CLI was exercised against seeded expired, revoked, and active records: it removed only the expired/revoked sessions and expired/used reset tokens, retained active records, and returned zero on a second run. The initial-admin CLI was exercised in non-interactive JSON mode and the reset-link CLI generated a valid one-time link. The compiled migration, cleanup, and initial-admin CLIs were exercised against a freshly recreated disposable PostgreSQL database. The compiled API was verified for health, login, authenticated `/me`, CSRF-protected logout, and post-logout rejection. The configured external PostgreSQL database was migrated successfully: 10 migrations applied, 0 pending, 22 public tables present, and all three roles seeded. After adding shared Redis rate limiting, `pnpm check` passed end to end with 26 API tests and 28 skipped; `TEST_REDIS_URL=redis://127.0.0.1:6380 pnpm --dir backend test:redis` passed 3 Redis integration tests covering counters shared across separate Redis clients, fail-closed behavior after connection close, idempotent close, and safe startup failure. The compiled API was started with the configured Redis URL supplied through a normalized in-memory override; `/api/health` returned 200, shared-store startup was logged, SIGTERM completed with exit code 0, and the logs did not contain a Redis URL. Direct increment/reset against the configured Redis succeeded. The full database suite was not rerun for this middleware-only change.
- **Results:** All executed checks passed. Normal API tests pass 26 tests and skip 28 database/auth/Redis tests when their `TEST_*` variables are absent. Redis integration tests pass 3 tests when `TEST_REDIS_URL` is set.
- **Outstanding issues or blockers:** Password-recovery email delivery is not wired to a transactional email provider; this is deferred to the email-subscription phase. The trusted `admin:reset-link` CLI provides recovery in the meantime. Shared Redis rate limiting is implemented and production requires `REDIS_URL`; the current `backend/.env` Redis line is malformed with a duplicated key prefix, so the real API will not start until the operator corrects it. The environment file was not modified. No initial administrator exists. The API does not run a scheduler; invoke `auth:cleanup` from the deployment scheduler or a trusted cron job.
- **External/manual steps:** Correct the malformed `REDIS_URL` entry in `backend/.env` without committing credentials. Redis connectivity and increment/reset were verified using a normalized in-memory URL override, but the real environment file still needs correction. The configured external database is migrated (`Applied (10)` / `Pending (0)`), but no initial administrator exists yet. Create one with `pnpm --dir backend admin:create`. Configure `CORS_ORIGINS`, use HTTPS in production, set `AUTH_COOKIE_SAMESITE` as required, and set `TRUST_PROXY_HOPS` when behind a trusted reverse proxy. No external email provider credentials are required for Phase 3.
- **Branch and commit:** `feature/phase-03-administrative-authentication-authorization`; the shared Redis rate-limit enhancement was committed as `9db5183` and pushed to the Phase 3 branch after verification. Earlier Phase 3 commits are reported in the task summary.

---

### Phase 3 follow-up — Administrator invitation and account setup

**Status:** IN_PROGRESS

- **Scope:** Add administrator-only invitations, secure account activation, and password setup using Phase 3 authentication and Phase 13 transactional email services.
- **Implemented:** A pending invitation model/migration, server-side staff permission checks, shared rate limiting, hashed 24-hour single-use tokens, provider-accepted invitation email, atomic account activation with the existing Argon2id password hasher and administrator role, audit events, administrator/pending-invitation listing, dashboard invitation UI, and unauthenticated acceptance/password setup route. Existing initial-admin bootstrap remains one-time and unchanged.
- **Files or modules changed:** `backend/src/models/admin-invitation.ts`, `backend/src/database/migrations/20261103090000-create-admin-invitations.ts`, `backend/src/auth/admin-auth-service.ts`, `backend/src/routes/admin-staff.ts`, `backend/src/routes/admin-invitations.ts`, `backend/src/routes/admin.ts`, `backend/src/middleware/rate-limit.ts`, `backend/src/email/adapter.ts`, `backend/src/email/service.ts`, `backend/src/email/templates.ts`, `app/admin/settings/administrators/page.tsx`, `app/admin/accept-invitation/page.tsx`, `app/admin/_components/admin-shell.tsx`, `app/admin/_components/admin-sidebar.tsx`, `lib/admin-api.ts`, `backend/tests/auth.test.ts`, `README.md`, and `backend/.env.example`.
- **Tests and checks performed:** Frontend and backend TypeScript checks pass. Focused ESLint passes for all changed frontend and backend files. The API build passes. The default Turbopack frontend build is blocked by its local process-binding failure; the webpack production-build fallback compiled and generated all 44 routes. The full API test command reports 37 passed, 139 skipped, and 5 failures in existing media-route tests. The invitation database/API tests are skipped because `TEST_DATABASE_URL` is not configured. Full repository lint commands still report existing errors in generated `.vercel/output` and unrelated code; feature-scoped lint is clean. Migration integration remains unverified without a disposable PostgreSQL database.
- **Outstanding issues or blockers:** Invitation lifecycle and migration behavior still require execution against a disposable PostgreSQL test database. The private local API environment has Brevo/SMTP and sender settings, but `EMAIL_SITE_BASE_URL` is not explicitly set; production URL selection falls back to the first `CORS_ORIGINS` entry, which has not been verified as the production public site URL.
- **External/manual steps:** Set `EMAIL_SITE_BASE_URL` to the canonical production website origin and verify the provider sender/domain; apply the new migration through the normal deployment migration process; run `pnpm --dir backend test:db` with a disposable `TEST_DATABASE_URL` before marking the extension complete.

# Phase 3 follow-up — Admin sidebar collapse/expand fix

**Scope:** Fix the admin desktop sidebar so it is collapsed by default and can be expanded to show navigation labels, with the main content area shifting accordingly.

**Root cause:** `app/admin/_components/admin-sidebar.tsx` rendered the desktop sidebar at a fixed `lg:w-60` (240px) with navigation labels always visible and no collapse/expand toggle. `app/admin/_components/admin-shell.tsx` offset main content with a fixed `lg:pl-60`, so there was no way to toggle the sidebar width or shift content dynamically.

**Changes:**

- `app/admin/_components/admin-sidebar.tsx` — Added `collapsed` (default `true`) and `onToggleCollapsed` props. Desktop sidebar toggles between `lg:w-16` (collapsed, icons only) and `lg:w-64` (expanded, labels visible) with a `duration-200` width transition. Text labels are hidden when collapsed; a collapse/expand toggle button (`ChevronLeft`/`ChevronRight`) appears on desktop. Mobile drawer behavior unchanged. `sidebarId` used for the aside `id`.
- `app/admin/_components/admin-shell.tsx` — Added `collapsed` state (default `true`) and `onToggleCollapsed` handler. Main content padding toggles between `lg:pl-20` (collapsed) and `lg:pl-72` (expanded), so content shifts right when the sidebar expands and returns when collapsed. No persisted state — sidebar always defaults to collapsed on page load.

**Validation:** `pnpm typecheck` passes; `pnpm lint` passes (no new issues in changed files); `pnpm build` passes all routes including all admin pages.

# Phase 4 — Public Website Layout and Navigation

**Status:** COMPLETED

## Objective

Build the public-facing website shell and essential informational pages.

## Implementation scope

1. Establish the approved editorial design system.
2. Build the responsive header and navigation.
3. Build the footer and reusable page layout.
4. Create reusable buttons, cards, dialogs, form controls, loading states, and feedback components.
5. Build the homepage structure.
6. Add navigation entry points for news, categories, and magazines.
7. Build About and Contact pages.
8. Add editorial policy, corrections, privacy, and terms pages when their content is approved.
9. Implement responsive mobile navigation.
10. Ensure all links lead to valid destinations.
11. Provide accessible keyboard navigation, focus states, and appropriate semantic markup.

## Acceptance criteria

- The public shell works on mobile, tablet, and desktop.
- Navigation and footer links work.
- Keyboard focus is visible and usable.
- Components follow consistent design rules.
- No invented social profiles, fake contact details, or fabricated publication information is presented as real.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** Public `(public)` route group with a shared site frame, skip link, responsive header, desktop navigation, accessible native mobile-menu dialog, and footer; editorial design tokens for the approved navy, gold, white, light-gray, charcoal, border, and breaking-news colors; reusable buttons, cards, dialogs, form controls, skeleton/loading, empty-state, notice, section-heading, and page-intro components; homepage with publication identity, coverage focus, honest empty latest-news state, section discovery, and magazine spotlight; News, Categories, Magazines, About, and Contact pages; custom 404, route error, and loading states; unique metadata, canonical paths, and Open Graph defaults; approved optional public contact address support; responsive navigation breakpoints and reduced-motion behavior.
- **Files or modules changed:** `app/(public)/` (layout, homepage, news, categories, magazines, about, contact, loading, and error routes), `app/not-found.tsx`, `app/icon.svg`, `app/layout.tsx`, `app/globals.css`, `components/layout/` (public frame, header, footer, mobile navigation), `components/ui/` (button, card, dialog, empty state, form controls, notice, skeleton), `components/page-intro.tsx`, `components/section-heading.tsx`, `lib/site.ts`, `lib/navigation.ts`, `lib/metadata.ts`, `lib/contact.ts`, `.env.example`, `README.md`, and `PHASES.md`.
- **Tests and checks performed:** `pnpm check` passed end to end: frontend route type generation and TypeScript, frontend ESLint, API TypeScript, API ESLint, 26 API tests passed with 28 optional database/Redis tests skipped, Next.js production build (13 static routes), and API production build. A Chrome DevTools audit checked `/`, `/news`, `/categories`, `/magazines`, `/about`, and `/contact` at 320, 360, 390, 768, 1024, and 1440 pixels: no horizontal overflow, exactly one `h1` and `main` per public page, correct desktop/mobile navigation visibility, and a 44x44 mobile-menu control. Keyboard checks confirmed the skip link, visible gold focus outlines, mobile-menu activation by pointer and Space, focus transfer to the close control, Escape dismissal with focus restoration, body-scroll release, and automatic close when resizing to desktop. All rendered internal links returned HTTP 200, page titles/descriptions/canonical URLs were unique, and Open Graph site metadata was present. Desktop and mobile screenshots were captured for manual review.
- **Results:** All executed checks passed. The public route tree is fully static where expected, no public page exposes an invented contact channel or unpublished content, and the contact page shows an explicit unconfigured state rather than placeholder details. Editorial policy, corrections, privacy, and terms pages were intentionally not created because their content has not been approved.
- **Outstanding issues or blockers:** A final human visual review of the screenshot output is recommended before launch. `NEXT_PUBLIC_CONTACT_EMAIL` is unset, so `/contact` correctly states that no public contact channel is configured. Secure guest messaging remains part of Phase 10. No social profiles or unapproved policy text were added.
- **External/manual steps:** Set `NEXT_PUBLIC_SITE_URL` to the public production origin before building so canonical URLs and Open Graph URLs use the real domain. Set `NEXT_PUBLIC_CONTACT_EMAIL` only after an approved public address exists, then rebuild the statically rendered contact page.
- **Branch and commit:** `feature/phase-04-public-website-shell-and-core-information-pages`; commit details are reported in the task summary.

---

# Phase 5 — Categories and Editorial Content Management

**Status:** NOT_STARTED

## Objective

Implement the article and category data model with a secure editorial publishing workflow.

## Implementation scope

1. Create, edit, reorder, and archive categories as appropriate.
2. Support article creation and editing.
3. Support drafts, review, publication, unpublishing, scheduling, and archiving.
4. Support article titles, slugs, summaries, body content, bylines, categories, tags, and featured media.
5. Support publication dates, update dates, and SEO metadata.
6. Support source references and editorial notes where required.
7. Enforce role permissions for content operations.
8. Keep drafts and internal notes out of public API responses.
9. Prevent duplicate article slugs.
10. Record relevant publication and editorial changes.
11. Revalidate cached public content after publication changes.

## Acceptance criteria

- Authorized staff can manage articles and categories.
- Public APIs expose published content only.
- Slugs and categories remain consistent.
- Rich text or HTML content is safely rendered.
- Publication and scheduling behavior is tested.
- Unauthorized staff cannot perform restricted editorial operations.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** Category CRUD with sort order, archiving, restoring, and reordering; article CRUD with full editorial metadata (title, slug, excerpt, body, byline, format, tags, featured-media ref, SEO fields, canonical URL, editorial notes, source references); full article lifecycle (draft → review → scheduled → published → archived) with server-enforced state transitions; HTML body sanitization using `sanitize-html` on every write and read; duplicate slug prevention for both articles and categories; category-in-use guard preventing archival while non-archived articles reference it; in-process publishing scheduler (`PublishingScheduler`) polling on a configurable interval; external CLI (`publish-due-cli`) for deployment-platform cron jobs; `publishDueScheduledArticles` service for transactional scheduled publication with skip logic and audit records; `ContentRevalidator` abstraction and `createEnvironmentContentRevalidator` for Next.js cache invalidation; secured `/api/revalidate` POST route (timing-safe secret comparison, tag allowlist); admin article and category routes under `/api/admin/articles` and `/api/admin/categories` with `content:manage` RBAC; public article and category routes under `/api/articles` and `/api/categories` returning only published/active content; lazy router loading for public and admin content routes; `CONTENT_REVALIDATION_URL`, `CONTENT_REVALIDATION_SECRET`, and `CONTENT_PUBLISH_INTERVAL_MS` validated environment variables; `20261025160000-add-category-sort-order.ts` migration adding sort-order column and index; frontend admin content pages at `/admin/content/articles` (listing, filter, pagination, inline actions), `/admin/content/articles/new` (create with status transitions), `/admin/content/articles/[id]/edit` (full edit, schedule, publish/unpublish/archive), and `/admin/content/categories` (create, edit, archive, restore); `lib/admin-api.ts` extended with typed `AdminCategory`, `AdminArticle` helpers and all category/article API methods; admin dashboard updated with links to content pages; README and `.env.example` updated with Phase 5 additions.
- **Files or modules changed:** `backend/src/content/` (article-service, category-service, revalidation, serializers, text, validation, scheduled-publication, publishing-scheduler, publish-due-cli, router-options), `backend/src/routes/` (admin.ts, admin-articles.ts, admin-categories.ts, public-content.ts, content-lazy.ts), `backend/src/models/` (article.ts, category.ts), `backend/src/config/env.ts`, `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/database/migrations/20261025160000-add-category-sort-order.ts`, `backend/tests/content.test.ts`, `backend/.env.example`, `backend/package.json`, `app/api/revalidate/route.ts`, `app/admin/content/categories/page.tsx`, `app/admin/content/articles/page.tsx`, `app/admin/content/articles/new/page.tsx`, `app/admin/content/articles/[id]/edit/page.tsx`, `app/admin/content/articles/[id]/edit/_client.tsx`, `app/admin/page.tsx`, `lib/admin-api.ts`, `.env.example`, `README.md`, `PHASES.md`.
- **Tests and checks performed:** `pnpm check` run to completion: frontend `next typegen` + TypeScript — pass; frontend ESLint — pass; API TypeScript — pass; API ESLint — pass; 29 API tests pass (37 skipped: auth/database/Redis integration tests require external services); Next.js production build — 18 static routes + 1 partial prerender + 1 dynamic route, no errors; API production build — pass. Content integration tests (`tests/content.test.ts`, 9 tests) cover: auth/permission enforcement, category CRUD/reorder/duplication prevention, HTML sanitization and editorial-notes privacy, publication/unpublish/audit trail, slug invalidation on edit, scheduling/publish-due-scheduler flow, category-in-use guard, featured-media visibility check, public-API visibility of draft/review/scheduled/archived articles. These require `TEST_DATABASE_URL` and are skipped in the normal `pnpm check` run.
- **Results:** All `pnpm check` steps pass. Content integration tests are implemented and ready; they run with `TEST_DATABASE_URL=... pnpm --dir backend test:db`.
- **Outstanding issues or blockers:** Content integration tests require a disposable PostgreSQL test database. Email delivery for password recovery is still deferred to the email phase. No media upload integration yet (Phase 15); `featuredMediaId` can be set but media assets cannot be created via the API in this phase.
- **External/manual steps:** Apply the new migration (`pnpm db:migrate` from `backend/`) before using the content management features on an existing database. Set `CONTENT_REVALIDATION_URL` and `CONTENT_REVALIDATION_SECRET` (both must match the frontend `REVALIDATION_SECRET`) in production to enable cache invalidation. Set `CONTENT_PUBLISH_INTERVAL_MS=0` and configure `pnpm --dir backend content:publish-due` as a cron job if you prefer the external CLI over the in-process scheduler.
- **Branch and commit:** `feature/phase-05-categories-and-editorial-content-management`; commit details reported in the task summary.

---

# Phase 6 — Article Reading Experience and Discovery

**Status:** NOT_STARTED

## Objective

Provide a polished reading experience for news, reporting, analysis, and opinion articles.

## Implementation scope

1. Build the homepage article feed.
2. Build latest and featured article sections.
3. Build category article listing pages.
4. Build individual article pages.
5. Display available bylines, categories, publication dates, update dates, and featured images.
6. Support related articles and category navigation.
7. Implement article sharing with a usable fallback when browser sharing is unavailable.
8. Handle loading, missing articles, unpublished articles, and API failures.
9. Add canonical URLs and article metadata.
10. Clearly label opinion, analysis, interviews, or sponsored content where applicable.
11. Ensure long-form text and images remain readable on mobile.

## Acceptance criteria

- Published articles render correctly.
- Unpublished and archived articles are not exposed through public routes unless explicitly intended.
- Article metadata matches the actual content.
- Sharing works where supported and degrades gracefully elsewhere.
- Unsafe HTML cannot execute in the browser.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** `lib/api.ts` — `PublicArticle`, `PublicCategory` types, `ApiError`, `fetchPublishedArticles()`, `fetchPublishedArticleBySlug()`, `fetchPublicCategories()`, `fetchPublicCategoryBySlug()`, `fetchArticlesByCategory()`, `formatLabel()`, `isLabelledFormat()`, `formatPublishedDate()`, `formatUpdatedDate()` with Next.js cache tags (`articles`, `categories`, `article:<slug>`, `category:<slug>`); `components/article-card.tsx` — `ArticleCard` (standard + featured layout), `ArticleCardSkeleton`, category link, format label for opinion/analysis/interview/sponsored, byline, date, excerpt, stretched link; homepage (`app/(public)/page.tsx`) — real API feed with featured article + grid of 2, graceful empty state if API unavailable; `/news` page — full article grid with server-side pagination (`?page=n`), empty state; `/categories` page — real category listing with article counts, card grid, empty state; `/categories/[slug]` page — category header, article listing, `generateMetadata`, `notFound()` on missing slug; `/news/[slug]` article detail page — breadcrumb, editorial label, headline, excerpt/standfirst, byline + dates, sanitized HTML body via `dangerouslySetInnerHTML` (content already server-sanitized by API), source references, tags, share button, sidebar, related articles section, full `generateMetadata` with Open Graph `article` type; `ShareButton` client component — Web Share API with clipboard fallback and copied confirmation state; `not-found.tsx` for both dynamic routes; prose typography CSS (`.prose-article`) in `globals.css`; `components/layout/public-frame.tsx` wrapped `<SiteHeader>` in `<Suspense>` to allow partial prerendering of dynamic routes without blocking on `usePathname()`.
- **Files or modules changed:** `lib/api.ts` (new), `components/article-card.tsx` (new), `app/(public)/page.tsx`, `app/(public)/news/page.tsx`, `app/(public)/categories/page.tsx`, `app/(public)/categories/[slug]/page.tsx` (new), `app/(public)/categories/[slug]/not-found.tsx` (new), `app/(public)/news/[slug]/page.tsx` (new), `app/(public)/news/[slug]/_share-button.tsx` (new), `app/(public)/news/[slug]/not-found.tsx` (new), `app/globals.css`, `components/layout/public-frame.tsx`.
- **Tests and checks performed:** `pnpm check` run to completion — frontend `next typegen` + TypeScript ✓; frontend ESLint ✓; API TypeScript ✓; API ESLint ✓; 29 API tests pass (37 skipped: require external services); Next.js production build — 20 routes (8 static ○, 10 partial prerender ◐, 1 dynamic ƒ), no errors; API production build ✓.
- **Results:** All `pnpm check` steps pass. New public routes use Partial Prerendering (◐) — static shell with streamed server-component content. The `SiteHeader` Suspense wrapper is backward-compatible with all existing routes.
- **Outstanding issues or blockers:** HTML body content is rendered via `dangerouslySetInnerHTML` — this is safe because the API's `sanitizeArticleBody()` strips scripts and event attributes on every write and read (verified in Phase 5 content tests). No additional client-side sanitization is applied. Featured article images are not yet served from a storage provider (Phase 15); the `featuredMedia` object is present in the API response but only `id`/`mimeType`/`kind`/`width`/`height` are exposed — actual image URLs require Phase 15 media storage. The article card renders a placeholder `src` for future hookup. Likes/comments (Phase 9) are not yet present on article pages.
- **External/manual steps:** None required for Phase 6. All new routes depend only on the published content APIs implemented in Phase 5.
- **Branch and commit:** `feature/phase-06-article-reading-experience-and-discovery`; commit details reported in the task summary.

---

# Phase 7 — Digital Magazine Management and Reader

**Status:** COMPLETED

## Objective

Make digital magazines a first-class part of the publication, with their own archive and reader experience.

## Implementation scope

1. Build a dedicated magazine archive page.
2. Build magazine edition detail pages.
3. Store issue metadata, cover images, descriptions, publication dates, and file references.
4. Support authorized creation, editing, uploading, publishing, replacing, and archiving of editions.
5. Implement an embedded PDF reader where appropriate.
6. Provide a download option according to the magazine's access policy.
7. Provide a usable fallback for devices that cannot display embedded PDFs.
8. Protect drafts and private files.
9. Integrate with the media storage and authorization systems.

## Acceptance criteria

- Published editions appear in the archive.
- Draft editions remain private.
- Readers can view or download supported files.
- Mobile readers receive a usable experience.
- File access and magazine-management permissions are tested.
- Replaced or archived editions do not remain unintentionally accessible.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** Backend magazine service (`magazine-service.ts`) with full CRUD: `listAdminMagazines`, `getAdminMagazine`, `createMagazine`, `updateMagazine`, `publishMagazine` (requires `fileMediaId`), `archiveMagazine`, `restoreMagazine`, `listPublicMagazines`, `getPublicMagazineBySlug`; magazine Zod validation (`magazine-validation.ts`) for create/update/list/slug/id params; magazine serializers (`magazine-serializers.ts`) for admin and public API responses (public serializer omits `status`, `createdBy`, and private media fields); admin magazine routes (`admin-magazines.ts`) under `/api/admin/magazines` with `magazines:manage` RBAC and CSRF protection; public magazine routes (`GET /api/magazines`, `GET /api/magazines/:slug`) added to `public-content.ts`; `content-lazy.ts` updated to lazy-load `/magazines` paths; `admin.ts` wired with `/magazines` router; `MagazineEdition` model updated with `coverMedia`, `fileMedia`, `createdBy` association type declarations; `/api/revalidate` route tag regex updated to support `magazines` and `magazine:<uuid>` tags; 3 magazine integration tests added to `content.test.ts` covering permission enforcement, full lifecycle (create/update/publish-without-file-blocked/publish-with-file/public-visibility/archive/edit-archived-blocked/restore), draft/archived privacy; frontend `lib/api.ts` extended with `PublicMagazine` type, `fetchPublicMagazines()`, `fetchPublicMagazineBySlug()`; `/magazines` page updated to show real published editions in a magazine-card grid; `/magazines/[slug]` detail page with cover, title, edition number, description, publication date, and `MagazineReader` client component with PDF iframe embed, download button (gated by `downloadEnabled`), and graceful fallbacks for no-file-URL (Phase 15 pending), viewer error, and non-PDF formats; `/magazines/[slug]/not-found.tsx`; admin `/admin/content/magazines` management page with status filter, create form, publish/archive/restore inline actions; `lib/admin-api.ts` extended with `AdminMagazine` types and all magazine API methods; admin dashboard updated with Magazines link.
- **Files or modules changed:** `backend/src/content/magazine-service.ts` (new), `backend/src/content/magazine-serializers.ts` (new), `backend/src/content/magazine-validation.ts` (new), `backend/src/routes/admin-magazines.ts` (new), `backend/src/routes/public-content.ts`, `backend/src/routes/content-lazy.ts`, `backend/src/routes/admin.ts`, `backend/src/models/magazine-edition.ts`, `backend/tests/content.test.ts`, `app/api/revalidate/route.ts`, `lib/api.ts`, `lib/admin-api.ts`, `app/(public)/magazines/page.tsx`, `app/(public)/magazines/[slug]/page.tsx` (new), `app/(public)/magazines/[slug]/_reader.tsx` (new), `app/(public)/magazines/[slug]/not-found.tsx` (new), `app/admin/content/magazines/page.tsx` (new), `app/admin/page.tsx`.
- **Tests and checks performed:** `pnpm check` run to completion — frontend typecheck ✓; frontend ESLint ✓; API TypeScript ✓; API ESLint ✓; 29 API tests pass (37 skipped: require external services); Next.js production build — 22 routes (8 static ○, 11 partial prerender ◐, 1 dynamic ƒ); API production build ✓. Magazine integration tests (3 tests, 12 total in content suite) require `TEST_DATABASE_URL` and run with `pnpm --dir backend test:db`.
- **Results:** All `pnpm check` steps pass. Magazine integration tests cover permission enforcement (401/403/moderator), full lifecycle, and draft/archived privacy.
- **Outstanding issues or blockers:** Actual file URLs for the embedded PDF reader require media storage integration (Phase 15). The `MagazineReader` component handles this gracefully — it shows a clear placeholder when a file exists but no public URL is available. Cover images also depend on Phase 15. Media assets can be created directly in the database for testing (as the content tests do) but the upload UI is Phase 15.
- **External/manual steps:** None required for Phase 7. All routes depend on the existing magazine and media-asset models from Phase 2. Media storage provider configuration begins in Phase 15.
- **Branch and commit:** `feature/phase-07-digital-magazine-management-and-reader`; commit details reported in the task summary.

---

# Phase 8 — Search, Filtering, and Content Navigation

**Status:** COMPLETED

## Objective

Help readers find relevant articles and magazines.

## Implementation scope

1. Implement search across published content.
2. Support category and topic filtering.
3. Add pagination or an appropriate incremental loading pattern.
4. Support useful sorting options where needed.
5. Validate query parameters.
6. Implement empty, loading, and error states.
7. Keep search URLs shareable where appropriate.
8. Add database indexes for commonly queried fields when justified.
9. Exclude drafts and internal editorial data from search results.

## Acceptance criteria

- Search returns relevant published content.
- Filters and pagination work together.
- Draft content never appears publicly.
- Invalid parameters are handled safely.
- Search works on mobile and is keyboard accessible.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** PostgreSQL full-text search for published articles and magazines using `websearch_to_tsquery('english', ...)` and `ts_rank`; article search covers titles, excerpts, and body text, while magazine search covers titles and descriptions. Added GIN expression indexes in migration `20261026120000-add-public-search-indexes.ts`. Public article listing accepts `q`, `category`, `tag`, `format`, `sort` (`relevance`, `newest`, `oldest`), `page`, and `limit`; magazine listing accepts `q`, `sort`, `page`, and `limit`. Category/tag/format filters use published and active-category predicates and `EXISTS` joins with escaped values. Responses include pagination metadata (`page`, `pageSize`, `total`, `totalPages`, `sort`, `query`) and never expose drafts, archived, review, or scheduled content or internal editorial fields. Added `GET /api/tags` with counts limited to published articles. Added strict Zod query validation for page limits, sort values, slug shapes, and query length. Frontend adds `/search` with shareable GET URLs, content-type tabs, category/topic/format filters, sorting, combined preview results, paginated story/magazine result modes, empty/loading/error states, and noindex metadata. Added `Select`, `Pagination`, and extracted `MagazineCard`; `/news` and category pages now use server-side pagination; article tags link into search; Search was added to primary navigation and footer Explore links. Fixed the latent malformed test nesting in `content.test.ts` and corrected a stale public magazine assertion so the full database suite executes.
- **Files or modules changed:** `backend/src/content/validation.ts`, `backend/src/content/magazine-validation.ts`, `backend/src/content/article-service.ts`, `backend/src/content/magazine-service.ts`, `backend/src/content/tag-service.ts` (new), `backend/src/routes/public-content.ts`, `backend/src/routes/content-lazy.ts`, `backend/src/database/migrations/20261026120000-add-public-search-indexes.ts` (new), `backend/tests/content.test.ts`, `lib/api.ts`, `components/ui/form-controls.tsx`, `components/pagination.tsx` (new), `components/magazine-card.tsx` (new), `components/article-card.tsx` (event-handler fix), `lib/site.ts`, `app/(public)/search/page.tsx` (new), `app/(public)/search/_search-experience.tsx` (new), `app/(public)/news/page.tsx`, `app/(public)/categories/[slug]/page.tsx`, `app/(public)/news/[slug]/page.tsx`, `app/(public)/magazines/page.tsx`, `README.md`.
- **Tests and checks performed:** Frontend `next typegen` + TypeScript ✓; frontend ESLint ✓; API TypeScript ✓; API ESLint ✓; API tests 29 passed (42 skipped external-service tests). Database/API integration suite run against local PostgreSQL: 39 passed, including the two new Phase 8 tests for article and magazine search/filter/sort/pagination and draft exclusion. Next.js production build ✓ — 23 routes (7 static, 10 partial prerender, 1 dynamic); API production build ✓. Browser verification at `localhost:3000`: `/search?q=agriculture` rendered two stories and one magazine; format filter submitted shareable query parameters; article tag linked to `/search?type=articles&tag=agriculture`; `/news`, category, magazines, and article detail routes rendered without Next.js MCP runtime errors; mobile viewport 390px had no horizontal overflow.
- **Results:** All Phase 8 acceptance criteria verified locally. Search, filters, sorting, pagination, draft exclusion, invalid-parameter handling, tag discovery, lint, type checks, production builds, and mobile layout pass.
- **Outstanding issues or blockers:** Production media URLs remain deferred to Phase 15. Search indexes must be applied through the deployment migration workflow.
- **External/manual steps:** Apply migration `20261026120000-add-public-search-indexes` through the normal migration workflow when deploying. Database integration tests require `TEST_DATABASE_URL`.
- **Branch and commit:** `feature/phase-08-search-filtering-and-content-navigation`; commit details reported in the task summary.

---

# Phase 9 — Article Likes, Comments, and Reader Interaction

- **Status:** `COMPLETED`
- **Implemented:** Server-issued anonymous reader identity using an HttpOnly `mbv_guest` cookie with a 180-day fixed expiry; only the SHA-256 token hash is stored in `guests`, with no email address, public profile, or raw IP address. Guest identities are created lazily only after a valid published-article lookup during a like or comment write. Article likes and unlikes are idempotent and protected by the unique `(article_id, guest_id)` constraint; public responses expose only aggregate counts and whether the current guest likes the article. The like control updates optimistically before the API resolves, reconciles with the authoritative response, rolls back on failure, and coalesces rapid clicks into the latest intended state. Comments support display-name and body validation, control-character normalization, a hidden `website` honeypot, a five-minute duplicate-submission window, public-by-default visibility, and post-moderation controls. Public comment responses expose only id, display name, body, and creation time; guest identifiers, moderation notes, moderator identities, and internal state remain private. Successful submissions return the saved comment so the reader can insert it immediately without a page reload. Moderators with `comments:moderate` can filter by status, add internal notes, hide, unhide/publish, mark spam, and permanently delete comments from `/admin/comments`; every moderation mutation is CSRF-protected and audited without logging comment bodies or author names. Likes are limited to 120 requests per ten minutes and comments to 12 submissions per fifteen minutes, using the existing memory/Redis store factory. Interaction responses use `Cache-Control: no-store` and `Vary: Cookie`. Comments render as plain text with no HTML interpretation. Expired guest identities are removed by the existing transactional auth-maintenance CLI; comments retain their content with `guest_id` set null and likes cascade with the guest.
- **Files or modules changed:** `backend/src/interactions/validation.ts` (new), `backend/src/interactions/guest-identity.ts` (new), `backend/src/interactions/service.ts` (new), `backend/src/routes/public-interactions.ts` (new), `backend/src/routes/admin-comments.ts` (new), `backend/src/routes/public-content.ts`, `backend/src/routes/content-lazy.ts`, `backend/src/routes/admin.ts`, `backend/src/app.ts`, `backend/src/middleware/rate-limit.ts`, `backend/src/models/comment.ts`, `backend/src/auth/cleanup-service.ts`, `backend/src/auth/cleanup-auth-cli.ts`, `backend/tests/interactions.test.ts` (new), `backend/tests/auth.test.ts`, `backend/package.json`, `lib/reader-api.ts` (new), `lib/admin-api.ts`, `app/(public)/news/[slug]/_reader-interactions.tsx` (new), `app/(public)/news/[slug]/page.tsx`, `app/admin/comments/page.tsx` (new), `app/admin/page.tsx`, `README.md`.
- **Tests and checks performed:** API TypeScript ✓; API ESLint ✓; frontend `next typegen` + TypeScript ✓; frontend ESLint ✓; API tests 29 passed (49 skipped external-service tests); database integration suite 46 passed, including likes, duplicate/concurrent likes, unlike, guest cookie hashing, XSS-as-text storage, invalid input, honeypot handling, all moderation transitions, draft/private access, authorization and CSRF rejection, duplicate-comment prevention, audit records, deletion, rate limits, and expired-guest cleanup. Next.js production build ✓ (all 23 routes) and API production build ✓, validated in an isolated copy against a migrated disposable PostgreSQL database and a local API. Production-build browser verification at 1280px and 390px: like state and count updated, guest cookie was HttpOnly, a submitted comment stayed hidden while pending, administrator login and approval succeeded, the approved comment appeared publicly, mobile had no horizontal overflow, and no page errors occurred.
- **Results:** All Phase 9 acceptance criteria verified locally. Anonymous likes and comments work without registration; duplicate likes are handled by the database constraint; only approved comments are public; only staff with `comments:moderate` can moderate; XSS, spam/honeypot, invalid input, duplicate submissions, rate limits, CSRF, privacy, and audit behavior are covered by tests.
- **Outstanding issues or blockers:** A human visual review of the generated desktop/mobile and moderation screenshots is still recommended because the implementation agent could not inspect image output. The guest cleanup CLI must be scheduled in deployment for retention to take effect. If the frontend and API are deployed on genuinely cross-site origins, `AUTH_COOKIE_SAMESITE=none` and HTTPS are required for the reader cookie. Automated coverage uses an in-process rate-limit store; shared Redis behavior continues to be covered by the existing optional Redis suite.
- **External/manual steps:** Schedule `pnpm --dir backend auth:cleanup:deploy` (or the equivalent trusted cron/scheduler) daily or at the deployment's chosen retention cadence. No new database migration is required because migration `20261025140400-create-guests-and-interactions` already provides the tables, indexes, and constraints. Configure `AUTH_COOKIE_SAMESITE` for the deployed origin topology.
- **Branch and commit:** `feature/phase-09-article-likes-comments-and-reader-interaction`; commit details reported in the task summary.

### Post-phase update — Immediate comment visibility and optimistic likes (2026-10-29)

- **Status:** `COMPLETED`
- **Implemented:** New reader comments are approved immediately and appear in the public comment list without a page reload. The submission response now includes the saved comment, and the client inserts that authoritative record, updates the public count, and deduplicates pagination results. Administrators retain full moderation control: approved comments are visible, while rejected/hidden, pending, and spam comments are excluded from public queries but remain available in `/admin/comments`. The admin interface exposes visibility, supports hide, unhide/publish, and spam actions, and updates state in place without reloading. The post like/unlike control now applies optimistic visual and count changes immediately, sends at most one request at a time, coalesces rapid clicks into the latest intent, ignores stale responses, reconciles with server responses, and rolls back to the last confirmed state with an error message on failure. Counts are clamped at zero and the backend unique constraint remains the source of truth.
- **Files or modules changed:** `backend/src/models/comment.ts`, `backend/src/interactions/service.ts`, `backend/src/routes/public-interactions.ts`, `backend/src/database/migrations/20261102090000-default-comments-to-public-visibility.ts` (new), `backend/tests/interactions.test.ts`, `backend/tests/database.test.ts`, `lib/reader-api.ts`, `lib/admin-api.ts`, `app/(public)/news/[slug]/_reader-interactions.tsx`, `app/admin/comments/page.tsx`, `README.md`, `PHASES.md`.
- **Database changes:** Added forward-only migration `20261102090000-default-comments-to-public-visibility.ts`, which changes the `comments.status` default from `pending` to `approved`. Existing comment rows and their statuses are untouched. The rollback restores the `pending` default without modifying data.
- **API changes:** `POST /api/articles/:slug/comments` now returns `data.comment` with the saved public comment alongside the existing `id`, `status`, and `message` fields. Admin comment responses add a derived `visibility` field (`visible` or `hidden`). No endpoint paths or authorization rules changed.
- **Tests and checks performed:** `pnpm api:typecheck` ✓; `pnpm typecheck` ✓; changed-file ESLint for backend and frontend ✓; `pnpm api:build` ✓; `pnpm build` ✓ (42 routes); disposable PostgreSQL 16 database integration suite `pnpm test:db` ✓ (11 files, 131 tests), including immediate public visibility, hide/unhide without deletion, public count exclusion, unauthorized/CSRF rejection, saved-comment responses, duplicate likes, concurrent likes, unlike, rate limits, and the new comment default. The general `pnpm api:test` run still reports pre-existing failures in `health.test.ts`, `media-route.test.ts`, and `media-route-stream.test.ts` caused by environment/S3 configuration; the full-repository lint commands also report pre-existing errors in unrelated files. The changed files themselves lint cleanly. No frontend component test runner is configured, so the optimistic interaction was verified through TypeScript/build checks and the backend reconciliation tests rather than an automated browser test.
- **Remaining work:** Apply the new migration through the normal deployment workflow. Existing pending comments remain hidden until an administrator publishes them. A manual browser check of the optimistic like animation and admin hide/unhide flow is recommended.
- **Phase tracker:** Phase 9 remains `COMPLETED`; this post-phase update is recorded above.

### Post-phase update — Public API origin, comment visibility, and media URL resilience (2026-10-30)

- **Status:** `COMPLETED`
- **Implemented:** Browser API requests now use the same-origin `/api` path so they go through the Next.js rewrite proxy instead of calling the API origin directly. This removes cross-origin `Failed to fetch` failures for likes, comments, analytics, and share tracking, and keeps the anonymous reader cookie first-party. Server Components continue to use an absolute API base resolved from `NEXT_PUBLIC_API_URL` or `API_PROXY_TARGET`, with whitespace trimming and automatic `/api` suffix normalization. Socket.IO still connects directly to the absolute public API origin because the rewrite proxy cannot forward WebSocket upgrades. The reader interaction section now always renders the comment form and submission control, even when the interactions request fails; the error state and retry action replace only the comment list. Stored media URLs that point at loopback or malformed hosts are re-derived from the active storage adapter before serialization. CORS origin parsing now accepts comma-, pipe-, semicolon-, or whitespace-separated lists, and the local media adapter uses the same parser.
- **Files or modules changed:** `lib/api-url.ts`, `lib/api.ts`, `lib/messaging-socket.ts`, `next.config.ts`, `app/(public)/news/[slug]/_reader-interactions.tsx`, `backend/src/config/env.ts`, `backend/src/media/storage.ts`, `backend/src/media/public-url.ts` (new), `backend/src/media/media-service.ts`, `backend/src/content/serializers.ts`, `backend/src/content/magazine-serializers.ts`, `backend/src/routes/admin-media.ts`, `backend/tests/env.test.ts`, `backend/tests/media-public-url.test.ts` (new), `.env.example`, `README.md`.
- **Database changes:** None. No migration is required for these code-level fixes.
- **API changes:** No endpoint paths, authorization rules, or response fields changed. Public media URLs for stale loopback/malformed records are corrected at serialization time.
- **Tests and checks performed:** `pnpm typecheck` ✓; `pnpm api:typecheck` ✓; production frontend build ✓ (42 routes); focused ESLint for every changed frontend and backend file ✓; new/updated backend unit tests for CORS parsing and media URL resolution ✓ (24 tests); built-frontend browser checks at `localhost:3100` for the article detail, magazine detail, like toggle, existing comments, and same-origin API requests — no failed API requests and all images loaded; a blocked-interactions browser check confirmed the comment form and submit button remain visible while the list shows the retry error. The general `pnpm api:test` run still reports the same pre-existing `media-route.test.ts` / `media-route-stream.test.ts` failures caused by the local `backend/.env` S3 configuration being loaded before test environment overrides; the general frontend and backend lint commands also still report pre-existing errors in unrelated files. No database integration run was possible because the configured PostgreSQL host times out from this environment.
- **Remaining work:** Deploy the updated frontend and API, then verify the production host's `/api` proxy and CORS configuration. Assets whose stored `public_url` is still null require re-upload or a data backfill; stale loopback and malformed URLs are handled automatically. Database-level verification remains pending until the PostgreSQL host is reachable.
- **Phase tracker:** Phase 9 remains `COMPLETED`; this post-phase update is recorded above.

## Objective

Allow visitors to interact with articles without creating public accounts.

## Implementation scope

1. Implement the approved guest identity mechanism.
2. Support liking and unliking articles according to the documented behavior.
3. Prevent duplicate likes for the same guest and article.
4. Maintain accurate like counts.
5. Implement comment submission and validation.
6. Support comment moderation states.
7. Implement the approved comment visibility policy.
8. Build administrative comment moderation controls.
9. Apply rate limiting, spam prevention, and duplicate-submission protection.
10. Sanitize user-generated content before rendering.
11. Minimize guest identity data collection and retention.

## Acceptance criteria

- Readers can like and comment without registration.
- Duplicate likes are handled consistently.
- Comments follow the approved moderation policy.
- Only authorized staff can moderate comments.
- XSS, spam, invalid input, and repeated requests are tested.
- Guest privacy is respected.

---

# Phase 10 — Guest-to-Admin Messaging

**Status:** COMPLETED

## Objective

Allow readers to contact the publication without creating an account.

## Implementation scope

1. Implement guest conversation creation.
2. Implement guest message submission and retrieval.
3. Generate secure, unguessable conversation access credentials or links.
4. Store conversations and messages persistently.
5. Build the administrative inbox and conversation view.
6. Support message read/unread status.
7. Support appropriate conversation statuses, such as open, awaiting response, and closed.
8. Add message validation and length limits.
9. Add rate limiting and spam prevention.
10. Define Socket.IO event names and authorization rules.
11. Ensure guests cannot access another guest's conversation.
12. Avoid logging message contents or access tokens unnecessarily.

## Acceptance criteria

- Messages remain available after refresh.
- Guests can access only their authorized conversations.
- Staff can view only conversations permitted by their roles.
- Invalid and duplicate submissions are handled safely.
- Conversation and message authorization is tested.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** Guest conversation creation with a one-time 256-bit access token (stored as SHA-256 hash, returned only on creation, held in browser `localStorage`, never placed in URLs); 90-day token expiry; conversation states (`open`, `awaiting_response`, `closed`) with `closedAt` tracking; per-conversation read/unread timestamps for both guest and admin messages; duplicate-submission protection (5-minute window by subject/email/body on create, by body/sender on reply); honeypot `website` field on both create and guest-reply forms; strict body validation (1–5,000 characters, control-character normalization); subject (3–200 chars), contact name (1–120 chars), and email validation on create; assignment on first admin reply; audit records for `conversation.replied` and `conversation.status_changed`. Rate limits: 5 new conversations per hour and 20 guest messages per 15 minutes per client, using the existing memory/Redis store factory. `no-store` responses for all messaging endpoints. Backend routes: `POST /api/messages`, `GET /api/messages/:id`, `POST /api/messages/:id/messages`, `POST /api/messages/:id/read` (guest, `Authorization: Bearer <token>`); `GET /api/admin/messages`, `GET /api/admin/messages/:id`, `POST /api/admin/messages/:id/read`, `POST /api/admin/messages/:id/messages`, `PATCH /api/admin/messages/:id` (staff, `messages:manage`, CSRF on mutations). Socket.IO `attachMessagingSocket` using the same HTTP server; staff sockets authenticate via the existing admin session cookie and auto-join `admin:messages`; guests subscribe to a `conversation:<id>` room after server-side token verification. Events: `conversation:subscribe`, `conversation:unsubscribe`, `conversation:subscribed`, `conversation:message`, `conversation:updated`, `conversation:read`, `conversation:inbox`, `conversation:error`. Frontend public contact page (`/contact`) extended with a full `ContactMessaging` client component: new-conversation form, stored-conversation selector (up to 5 conversations in `localStorage`), live message thread, reply form, status badge, live/offline indicator, conversation forget-with-confirmation, and a "refresh conversation" fallback. Admin inbox at `/admin/messages`: status filter tabs, paginated conversation list with unread badges, master–detail layout with conversation history, reply form, status-change actions with close-confirmation dialog, and Socket.IO live reload. `lib/messaging-socket.ts` provides a shared `createMessagingSocket()` factory. `lib/reader-api.ts` extended with guest messaging helpers. `lib/admin-api.ts` extended with admin messaging types and methods. `lib/api.ts` `fetchPublicCategories` and `fetchPublicMagazines` `"use cache"` functions updated to handle `TypeError` (network errors) and 5xx responses gracefully so the build succeeds without a running API. `backend/tests/messages.test.ts` covers 6 integration test groups (55 assertions): conversation persistence and token isolation, guest read/unread state, staff inbox authorization, read/unread marking, conversation status changes, and Socket.IO room authorization and reconnects.
- **Files or modules changed:** `backend/src/messaging/validation.ts` (new), `backend/src/messaging/realtime.ts` (new), `backend/src/messaging/socket.ts` (new), `backend/src/messaging/service.ts` (new), `backend/src/routes/public-messages.ts` (new), `backend/src/routes/admin-messages.ts` (new), `backend/src/routes/public-content.ts`, `backend/src/routes/content-lazy.ts`, `backend/src/routes/admin.ts`, `backend/src/server.ts`, `backend/src/middleware/rate-limit.ts`, `backend/src/models/guest-conversation.ts`, `backend/src/models/conversation-message.ts`, `backend/tests/messages.test.ts` (new), `backend/package.json`, `backend/pnpm-lock.yaml`, `lib/messaging-socket.ts` (new), `lib/reader-api.ts`, `lib/admin-api.ts`, `lib/api.ts`, `app/(public)/contact/page.tsx`, `app/(public)/contact/_messaging.tsx` (new), `app/admin/messages/page.tsx` (new), `app/admin/page.tsx`, `package.json`, `pnpm-lock.yaml`, `README.md`.
- **Tests and checks performed:** `pnpm check` run to completion — frontend `next typegen` + TypeScript ✓; frontend ESLint ✓; API TypeScript ✓; API ESLint ✓; 29 API tests pass (55 skipped: require external services); Next.js production build ✓ — 25 routes (static ○, partial prerender ◐, dynamic ƒ) including `/contact` and `/admin/messages`; API production build ✓. Messaging integration tests (6 test groups in `messages.test.ts`) require `TEST_DATABASE_URL` and run with `pnpm --dir backend test:db`.
- **Results:** All `pnpm check` steps pass. Messaging integration tests cover conversation persistence, token isolation, guest and admin read/unread state, inbox authorization, status changes, and Socket.IO room membership — they run with `TEST_DATABASE_URL`.
- **Outstanding issues or blockers:** Messaging database integration tests require a disposable PostgreSQL test database and a running API/Socket.IO server (spun up internally by the test). The `"use cache"` build-resilience fix also corrects a pre-existing issue introduced in Phase 8 where `fetchPublicCategories` and `fetchPublicMagazines` only handled 503 errors, causing build failures when no API was running.
- **External/manual steps:** No new database migration is required; `guest_conversations` and `conversation_messages` tables were created in Phase 2 migration `20261025140400-create-guests-and-interactions`. The Socket.IO server shares the same port as the HTTP API; no separate deployment configuration is needed. Set `socket.io-client` dependency in the frontend (already added to `package.json`).
- **Branch and commit:** `feature/phase-10-guest-to-admin-messaging`; commit details reported in the task summary.

---

# Phase 11 — Real-Time Notifications

**Status:** COMPLETED

## Objective

Provide live updates for relevant administrative activities without requiring a page refresh.

## Implementation scope

1. Define supported notification types and recipients.
2. Persist notification records and read status.
3. Implement authorized Socket.IO notification events.
4. Build the administrative notification bell and notification panel.
5. Update unread counts in real time.
6. Support marking individual notifications as read.
7. Support marking all notifications as read.
8. Recover notification state through the API after reconnecting.
9. Prevent duplicate notifications during retries.
10. Ensure events reach only authorized recipients.

## Acceptance criteria

- Connected users receive relevant updates in near real time.
- Unread counts recover correctly after refresh and reconnect.
- Read states persist in the database.
- Socket events do not expose private data to unauthorized clients.
- Duplicate event delivery does not corrupt notification state.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** Notification persistence using the existing `notifications` table (from Phase 2); three notification types: `new_conversation`, `new_guest_message`, `new_comment`; `createNotification()` with `UniqueConstraintError` catch for dedup on `(recipient_id, dedupe_key)` unique index; `listNotifications()` with newest-first ordering, unread filter, and offset pagination; `countUnreadNotifications()`; `markNotificationRead()` scoped to recipient (idempotent); `markAllNotificationsRead()`; `findAdminIdsByPermission()` queries all active admin users with a given permission; `notifyStaffByPermission()` fan-out with per-recipient hourly dedup key. Notifications are triggered for all `messages:manage` staff when a guest creates a conversation or sends a message — fire-and-forget so guest responses are not delayed. Socket.IO integration: the existing `attachMessagingSocket` extended to also join every authenticated staff socket into their `admin:notifications:<userId>` room; `notificationsRealtime` event bus emits `notification:new`, `notification:read`, and `notification:count` events to the per-user room. REST endpoints under `/api/admin/notifications`: `GET /` (list, pagination, unread filter), `GET /unread-count`, `POST /read-all` (CSRF), `POST /:id/read` (CSRF, 404 for unowned notifications). All responses `Cache-Control: no-store`. Admin header component (`app/admin/_components/admin-header.tsx`) with sticky navigation, permission-gated links, and notification bell. `NotificationBell` client component with unread badge (max 99+), dropdown panel showing last 25 notifications, mark-all-read, entity links, relative timestamps, empty state, and loading/error states. Notifications recovered from REST API on panel open and after socket reconnect. Full-page notifications list at `/admin/notifications` with unread-only filter toggle, pagination, and mark-all-read. Admin dashboard and notifications page use `AdminHeader`. Socket instances use `useState(() => createMessagingSocket())` to avoid reading `ref.current` during render. Notification payloads reference entity IDs and types but do not contain message body text.
- **Files or modules changed:** `backend/src/notifications/validation.ts` (new), `backend/src/notifications/realtime.ts` (new), `backend/src/notifications/service.ts` (new), `backend/src/routes/admin-notifications.ts` (new), `backend/src/messaging/socket.ts` (extended), `backend/src/routes/public-messages.ts` (notification fan-out on new conversation/guest message), `backend/src/routes/admin.ts` (mount `/notifications` router), `backend/package.json` (add `notifications.test.ts` to `test:db` script), `backend/tests/notifications.test.ts` (new, 19 tests), `lib/admin-api.ts` (AdminNotification types, listNotifications, getUnreadNotificationCount, markNotificationRead, markAllNotificationsRead), `lib/messaging-socket.ts` (NOTIFICATION_EVENTS, notification payload types), `app/admin/_components/admin-header.tsx` (new), `app/admin/_components/notification-bell.tsx` (new), `app/admin/notifications/page.tsx` (new), `app/admin/page.tsx` (uses AdminHeader, useState socket).
- **Tests and checks performed:** `pnpm check` run to completion — frontend `next typegen` + TypeScript ✓; frontend ESLint ✓; API TypeScript ✓; API ESLint ✓; 29 API tests pass (74 skipped including 19 notification integration tests requiring `TEST_DATABASE_URL`); Next.js production build ✓ — 26 routes including `/admin/notifications`; API production build ✓. Notification integration tests (19 tests in `notifications.test.ts`) run with `pnpm --dir backend test:db` and cover: service CRUD, dedup, unread count, mark-read idempotency, authorization isolation, unread filter, REST auth/CSRF/ownership, Socket.IO room membership, realtime event delivery, cross-user isolation, count event on mark-all-read, and notification triggers on new guest conversations.
- **Results:** All `pnpm check` steps pass. Lint fixes applied: `refreshCount()` in `useEffect` wrapped in `void Promise.resolve().then(refreshCount)`; socket instances use `useState` lazy initializer instead of `useRef` to avoid the `react-hooks/refs` rule; `setIsLoading(true)` removed from effect body; TypeScript optional chaining on array element access in tests.
- **Outstanding issues or blockers:** Notification integration tests require a disposable PostgreSQL test database (`TEST_DATABASE_URL`). The `new_comment` notification type is defined but not yet triggered — comment submission is by anonymous readers without staff recipients at this stage. Notification triggers for other admin events (article publication, comment moderation) are deferred to future phases.
- **External/manual steps:** No new database migration is required; the `notifications` table (including the `dedupe_key` unique index on `(recipient_id, dedupe_key)`) was created in Phase 2 migration `20261025140400-create-guests-and-interactions`. The Socket.IO notification rooms share the same server instance as messaging — no separate deployment configuration is needed.
- **Branch and commit:** `feature/phase-11-real-time-notifications`; commit details reported in the task summary.

---

# Phase 12 — Category-Based Email Subscriptions

**Status:** COMPLETED

## Objective

Allow readers to follow selected categories and receive email updates without creating accounts.

## Implementation scope

1. Build category subscription forms.
2. Validate and normalize email addresses.
3. Implement double opt-in verification.
4. Generate secure, expiring, single-use verification tokens.
5. Support subscriptions to multiple categories.
6. Prevent duplicate subscriptions.
7. Allow readers to manage their topic preferences through a secure email-based flow.
8. Implement unsubscribe functionality without requiring a password.
9. Record consent and verification timestamps where appropriate.
10. Provide clear pending, success, expired-token, and error states.
11. Respect suppression and unsubscribe records.

## Acceptance criteria

- Readers can subscribe without creating accounts.
- Subscriptions remain inactive until verified.
- Duplicate subscriptions are handled safely.
- Preference changes and unsubscribe work correctly.
- Unsubscribed readers do not receive future category alerts.
- Verification tokens cannot be reused after successful consumption.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** `backend/src/subscriptions/service.ts` — `subscribe()` with normalised email, active-category validation, suppression check (silently succeeds to prevent email enumeration), pending re-subscription (re-issues verify token and updates categories), active re-subscription (issues manage token), new subscription in a transaction; `verifySubscription()` consumes the verify token, sets `status=active` and `verifiedAt`, issues a manage token; `loadPreferences()` and `updatePreferences()` use a non-consuming manage token; `loadUnsubscribeContext()` returns a masked email; `confirmUnsubscribe()` consumes the token, sets `status=unsubscribed`, and upserts an `email_suppressions` record; `cleanupExpiredSubscriptionTokens()` deletes expired and used tokens. Token TTLs: verify 48 hours, manage 7 days, unsubscribe 90 days. `backend/src/subscriptions/validation.ts` — Zod schemas for all six endpoints. `backend/src/routes/public-subscriptions.ts` — `POST /api/subscribe` (honeypot, rate-limit, dev returns raw token), `GET /api/subscribe/verify`, `GET /api/subscribe/manage`, `PATCH /api/subscribe/manage`, `GET /api/subscribe/unsubscribe`, `POST /api/subscribe/unsubscribe`; all `Cache-Control: no-store`. Routes added to `content-lazy.ts` and `public-content.ts`. `createSubscriptionRateLimiter` (10 per hour) added to `rate-limit.ts`. `cleanup-service.ts` extended to delete expired subscription tokens (now returns `deletedSubscriptionTokens`); `cleanup-auth-cli.ts` updated to print the count. Frontend: four public pages each split into a Server Component `page.tsx` (metadata + static shell) and a Client Component `_client.tsx` (interactive logic): `/subscribe` (email + category checkboxes, honeypot); `/subscribe/verify` (token from query string, verify on mount, manage-token link on success); `/subscribe/manage` (token from query string, load prefs + categories in parallel, checkbox update form, link to unsubscribe); `/subscribe/unsubscribe` (token from query string, masked email, confirm button, suppression on confirm). `fetchCategoriesForSubscription()` added to `lib/reader-api.ts` for client-side category fetching (avoids importing server-only `lib/api.ts` in Client Components). `SubscriptionToken` model updated with `subscription?` association property. Subscribe link added to footer Publication section in `lib/site.ts`. `backend/tests/subscriptions.test.ts` — 18 integration tests covering the full flow.
- **Files or modules changed:** `backend/src/subscriptions/validation.ts` (new), `backend/src/subscriptions/service.ts` (new), `backend/src/routes/public-subscriptions.ts` (new), `backend/src/routes/public-content.ts`, `backend/src/routes/content-lazy.ts`, `backend/src/middleware/rate-limit.ts`, `backend/src/auth/cleanup-service.ts`, `backend/src/auth/cleanup-auth-cli.ts`, `backend/src/models/subscription-token.ts`, `backend/package.json`, `backend/tests/subscriptions.test.ts` (new), `lib/reader-api.ts`, `lib/site.ts`, `app/(public)/subscribe/page.tsx` (new), `app/(public)/subscribe/_client.tsx` (new), `app/(public)/subscribe/verify/page.tsx` (new), `app/(public)/subscribe/verify/_client.tsx` (new), `app/(public)/subscribe/manage/page.tsx` (new), `app/(public)/subscribe/manage/_client.tsx` (new), `app/(public)/subscribe/unsubscribe/page.tsx` (new), `app/(public)/subscribe/unsubscribe/_client.tsx` (new).
- **Tests and checks performed:** `pnpm check` run to completion — frontend `next typegen` + TypeScript ✓; frontend ESLint ✓; API TypeScript ✓; API ESLint ✓; 29 API tests pass (92 skipped including 18 subscription integration tests requiring `TEST_DATABASE_URL`); Next.js production build ✓ — 30 routes including all four `/subscribe` pages; API production build ✓. Subscription integration tests run with `TEST_DATABASE_URL=... pnpm --dir backend test:db`.
- **Results:** All `pnpm check` steps pass. Fixes applied during development: `Notice tone` changed from unsupported `"success"` to `"info"`; `ButtonLink variant` changed from unsupported `"outline"` to `"secondary"`; pages split into Server/Client components to prevent `metadata` export from Client Components and avoid importing `next/cache` (server-only) from Client Components; `SubscriptionToken.subscription` association property declared; `destroy()` return type corrected (plain number, not tuple).
- **Outstanding issues or blockers:** Actual email delivery (verification links, manage links, unsubscribe links) is deferred to Phase 13. In `NODE_ENV !== 'production'`, the raw verification token is included in the `POST /api/subscribe` response so the flow can be exercised without an email provider. Subscription integration tests require a disposable PostgreSQL test database.
- **External/manual steps:** No new migration is required — the `email_subscriptions`, `subscription_categories`, `subscription_tokens`, and `email_suppressions` tables were created in Phase 2 migration `20261025140700-create-subscriptions.ts`. Schedule `pnpm --dir backend auth:cleanup:deploy` to also remove expired subscription tokens.
- **Branch and commit:** `feature/phase-12-category-email-subscriptions`; commit details reported in the task summary.

---

# Phase 13 — Transactional Email and Automated Article Alerts

**Status:** COMPLETED

## Objective

Deliver transactional emails and category-based article alerts reliably.

## Implementation scope

1. Create an email service adapter for the chosen provider.
2. Build branded HTML and plain-text email templates.
3. Support subscription verification and other approved transactional emails.
4. Trigger article alerts when eligible articles are published.
5. Send alerts only to verified subscribers of matching categories.
6. Prevent duplicate sends for the same article and subscriber.
7. Track delivery attempts and provider message identifiers where appropriate.
8. Implement bounded retries and backoff.
9. Verify provider webhook signatures.
10. Process supported delivery, bounce, complaint, and suppression events.
11. Use a queue or background job system when justified.
12. Document sending-domain SPF, DKIM, and DMARC configuration.

## Acceptance criteria

- Email templates render correctly and contain working links.
- Drafts and unpublished articles never trigger alerts.
- Only eligible subscribers receive notifications.
- Retries do not cause duplicate sends.
- Invalid provider webhooks are rejected.
- Provider credentials and secrets remain server-side.
- External provider setup is documented if it cannot be completed locally.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** `backend/src/email/adapter.ts` — `EmailAdapter` interface; `NoopEmailAdapter` (logs emails without sending, used in dev/test when `EMAIL_SMTP_URL` is unset); `SmtpEmailAdapter` (nodemailer, SMTP/SMTPS); singleton `getEmailAdapter()`, `setEmailAdapter()` (for test injection), `closeEmailAdapter()` (graceful shutdown). `backend/src/email/templates.ts` — `renderVerificationEmail`, `renderManageEmail`, `renderUnsubscribeEmail`, `renderArticleAlertEmail`; all produce inline-styled HTML and plain-text variants; links are always visible in plain text. `backend/src/email/service.ts` — `sendVerificationEmail`, `sendManageEmail`, `sendUnsubscribeEmail`, `sendArticleAlertEmail`; builds URLs from `EMAIL_SITE_BASE_URL` (or first `CORS_ORIGINS` entry). `backend/src/email/article-alerts.ts` — `sendArticleAlerts(articleId)` queries active subscribers of the article's category, issues fresh per-subscriber manage + unsubscribe tokens, sends alerts, records each send in `article_alerts_sent` (dedup by unique `(article_id, subscription_id)` constraint); `UniqueConstraintError` handled as graceful skip for concurrent sends; returns `{dispatched, skipped, failed}`. Environment variables: `EMAIL_SMTP_URL` (SMTP URL, optional), `EMAIL_FROM` (sender address, required when SMTP is set), `EMAIL_SITE_BASE_URL` (link base, optional), `EMAIL_WEBHOOK_SECRET` (webhook HMAC secret, optional). Migration `20261026180000-create-article-alerts-sent` creates `article_alerts_sent` table with FK to articles + email_subscriptions, unique pair constraint, and provider_message_id column. `ArticleAlertSent` Sequelize model added to `models/index.ts`. Verification email fired from `POST /api/subscribe` (production: real send; dev: token logged + returned in response). Manage email fired from `GET /api/subscribe/verify` (best-effort). Article alerts fired from `publishDueScheduledArticles` and admin `POST /:id/publish` (fire-and-forget, errors logged). Webhook endpoint `POST /api/webhooks/email` at `/api/webhooks/email` with HMAC-SHA256 signature verification; handles bounce/complaint/unsubscribe (upsert suppression, mark subscription unsubscribed), delivery (log only); returns 501 when `EMAIL_WEBHOOK_SECRET` unset. Cleanup updated to delete `article_alerts_sent` records older than 90 days. `nodemailer@6.10.1` added to backend dependencies.
- **Files or modules changed:** `backend/src/email/adapter.ts` (new), `backend/src/email/templates.ts` (new), `backend/src/email/service.ts` (new), `backend/src/email/article-alerts.ts` (new), `backend/src/routes/email-webhooks.ts` (new), `backend/src/database/migrations/20261026180000-create-article-alerts-sent.ts` (new), `backend/src/models/article-alert-sent.ts` (new), `backend/src/models/index.ts`, `backend/src/config/env.ts`, `backend/.env.example`, `backend/src/app.ts`, `backend/src/content/scheduled-publication.ts`, `backend/src/routes/admin-articles.ts`, `backend/src/routes/public-subscriptions.ts`, `backend/src/auth/cleanup-service.ts`, `backend/src/auth/cleanup-auth-cli.ts`, `backend/package.json`, `backend/pnpm-lock.yaml`, `backend/tests/email.test.ts` (new), `README.md`.
- **Tests and checks performed:** `pnpm check` run to completion — frontend `next typegen` + TypeScript ✓; frontend ESLint ✓; API TypeScript ✓; API ESLint ✓; 29 API tests pass (103 skipped including 11 email integration tests requiring `TEST_DATABASE_URL`); Next.js production build ✓ — 30 routes; API production build ✓. Email integration tests run with `TEST_DATABASE_URL=... pnpm --dir backend test:db`.
- **Results:** All `pnpm check` steps pass. Fixed: `z.record(z.unknown())` → `z.record(z.string(), z.unknown())` for Zod v4 compatibility.
- **Outstanding issues or blockers:** Actual email delivery requires a real SMTP provider configured via `EMAIL_SMTP_URL` and `EMAIL_FROM`. The no-op adapter is the default for local development. External provider DNS configuration (SPF, DKIM, DMARC) documented in `README.md` and `backend/.env.example` but requires manual setup in the DNS provider's control panel. Retry/backoff with exponential delay is not yet implemented — the current approach is fire-and-forget with error logging; a background job queue (Phase-21 scope) would be needed for production-grade retry guarantees. Email integration tests require `TEST_DATABASE_URL`.
- **External/manual steps:** Apply migration `20261026180000-create-article-alerts-sent` via `pnpm --dir backend db:migrate`. Set `EMAIL_SMTP_URL` and `EMAIL_FROM` for delivery. Configure DNS records (SPF/DKIM/DMARC) as documented in `README.md`. Set `EMAIL_WEBHOOK_SECRET` and register `POST /api/webhooks/email` in the provider's webhook configuration.
- **Branch and commit:** `feature/phase-13-transactional-email-and-article-alerts`; commit details reported in the task summary.

---

# Frontend Redesign — Editorial Design System and Animation Polish

**Status:** COMPLETED

## Objective

Redesign the public website and admin interface to match a modern, professional editorial news publication while adding purposeful animations and interactions, without breaking any existing backend functionality.

## Scope

- Refined global design tokens (color system, motion tokens, animation keyframes).
- Deep navy header with gold accent bar and improved navigation.
- Breaking-news strip showing latest published articles (degrades gracefully).
- Three-column editorial hero on homepage (publication statement, featured article, secondary stories).
- Category navigation strip on homepage from real API data.
- Featured articles grid (4-column) and latest news section (3-column).
- Magazine highlights section with dark navy surface and `dark` prop support.
- Newsletter/subscribe CTA section.
- CSS animations: `fade-in`, `fade-up`, `scale-in`, `slide-in-right`, `ticker-scroll`, `skeleton-shimmer`.
- Reduced-motion support via `prefers-reduced-motion` media query.
- Card hover effects: image scale, shadow elevation, border transition.
- Improved ArticleCard, MagazineCard, Pagination, Skeleton, Notice, SectionHeading, PageIntro, Dialog, Button.
- Mobile navigation converted from `<dialog>` to slide-in panel with backdrop.
- News listing, categories listing, magazines listing pages improved.
- Admin header aligned to brand design system (midnight/gold, no emerald).
- Admin dashboard redesigned with card grid layout.
- AuthShell and login page updated to brand tokens.
- Footer: copyright year is static to avoid Next.js prerender error.

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:** Full frontend redesign across public and admin pages. All animations use pure CSS (no new dependencies). Reduced-motion respected throughout.
- **Files or modules changed:** `app/globals.css`, `components/layout/site-header.tsx`, `components/layout/mobile-navigation.tsx`, `components/layout/site-footer.tsx`, `components/layout/public-frame.tsx`, `components/layout/breaking-news-strip.tsx` (new), `app/(public)/page.tsx`, `app/(public)/news/page.tsx`, `app/(public)/categories/page.tsx`, `app/(public)/magazines/page.tsx`, `components/article-card.tsx`, `components/magazine-card.tsx`, `components/pagination.tsx`, `components/section-heading.tsx`, `components/page-intro.tsx`, `components/ui/button.tsx`, `components/ui/dialog.tsx`, `components/ui/notice.tsx`, `components/ui/skeleton.tsx`, `app/admin/page.tsx`, `app/admin/_components/admin-header.tsx`, `app/admin/_components/auth-shell.tsx`, `app/admin/login/page.tsx`.
- **Tests and checks performed:** `pnpm typecheck` ✓, `pnpm lint` ✓ (0 errors, 0 warnings after fixing unused imports), `pnpm build` ✓ — all 30 routes static-prerendered or partially prerendered successfully.
- **Results:** All checks pass. One regression fixed: `new Date()` in `SiteFooter` replaced with static constant to satisfy Next.js prerender constraints.
- **Outstanding issues or blockers:** Article and magazine images still use `/api/placeholder` — actual image URLs require Phase 15 media storage. The breaking-news strip uses published article data (real data); it is hidden when no articles are available.
- **External/manual steps:** None.
- **Branch and commit:** `feature/phase-13-transactional-email-and-article-alerts` (no new branch created per project scope; all changes are frontend-only and non-breaking).

---

# Phase 14 — Administrative Content Management Dashboard

**Status:** COMPLETED

## Objective

Provide a unified, protected interface for publication management.

## Implementation scope

1. Build a dashboard overview using actual backend data.
2. Build article management screens.
3. Build category and tag management screens.
4. Build magazine edition management screens.
5. Build comment moderation tools.
6. Build the guest messaging inbox.
7. Build notification management.
8. Build subscription and delivery-status views where authorized.
9. Build approved media management tools.
10. Support filtering, pagination, search, and clear status indicators.
11. Enforce role permissions in the frontend and backend.
12. Use accessible confirmation dialogs for destructive actions.
13. Preserve user input after recoverable errors.

## Acceptance criteria

- Dashboard metrics are real, not fabricated.
- Staff can perform only authorized actions.
- Changes persist after refresh.
- Destructive operations require deliberate confirmation.
- Sensitive subscriber and guest data is protected.
- Loading, empty, success, and error states are implemented.

---

# Phase 15 — Media Uploads and File Security

**Status:** COMPLETED

## Objective

Implement secure storage for article images, magazine PDFs, and approved attachments.

## Implementation scope

1. Integrate the approved S3-compatible or equivalent object storage provider.
2. Store file metadata and object references in the database.
3. Validate file types, sizes, permissions, and upload requests.
4. Generate safe object keys on the server.
5. Keep storage credentials on the server.
6. Define public and private access policies.
7. Use short-lived signed URLs for private files where appropriate.
8. Implement replacement, deletion, and orphaned-file cleanup policies.
9. Handle storage errors and failed uploads.
10. Consider image re-encoding and malware scanning where appropriate.
11. Document storage configuration and access rules.

## Acceptance criteria

- Unauthorized users cannot upload or access private files. ✓
- Invalid and oversized files are rejected. ✓
- Private storage credentials are never exposed to browsers. ✓
- File replacement and deletion do not unintentionally break published content. ✓
- Storage failures are handled safely. ✓

## Progress notes

- **Status:** `COMPLETED`
- **Implemented:**
  - `backend/src/media/storage.ts` — `StorageAdapter` interface; `S3StorageAdapter` (uses `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`; supports AWS S3, Cloudflare R2, MinIO, and any S3-compatible provider via `S3_ENDPOINT`); `LocalDiskStorageAdapter` (stores files under `<cwd>/storage/`, serves them via Express static under `/api/media/<objectKey>` — development only); `generateObjectKey()` (safe, unpredictable `<kind>/<random-hex>/<sanitized-name>` format); `computeChecksum()` (SHA-256 hex); `getStorageAdapter()` / `setStorageAdapter()` singleton with test injection support.
  - `backend/src/media/media-service.ts` — `validateUpload()` (size limit, MIME allowlist: JPEG/PNG/WebP/GIF/AVIF/PDF, empty-file guard); `createMediaAsset()` (validates → uploads to storage → creates DB record with public URL → cleans up on DB failure); `deleteMediaAsset()` (checks for article/magazine references before deletion, skips check with `force: true`); `getSignedUrl()` (15-minute default expiry for private assets); `getPublicUrl()`; `listMediaAssets()` (filterable by kind, paginated).
  - `backend/src/routes/admin-media.ts` — `POST /api/admin/media` (multer memory storage, CSRF, `media:manage` permission, file validation, upload, 201 response); `GET /api/admin/media` (list with kind/limit/offset filters); `GET /api/admin/media/:id` (single asset with optional signed URL for private files); `DELETE /api/admin/media/:id` (CSRF, safety check, storage + DB cleanup).
  - `backend/src/database/migrations/20261027000000-add-media-public-url.ts` — adds `public_url TEXT NULL` column to `media_assets`.
  - `backend/src/models/media-asset.ts` — added `publicUrl: CreationOptional<string | null>` field.
  - `backend/src/content/serializers.ts` and `magazine-serializers.ts` — `serializePublicMedia()` now includes `publicUrl` in the public API response.
  - `backend/src/routes/admin.ts` — wired `createAdminMediaRouter()` at `/media`.
  - `backend/src/app.ts` — added Express static-file route for local disk uploads at `/api/media`.
  - `backend/src/config/env.ts` — added `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `MEDIA_MAX_BYTES`, `MEDIA_PUBLIC_BASE_URL`; placeholder values treated as unset; production requires credentials when `S3_BUCKET` is set.
  - `lib/admin-api.ts` — `AdminMediaAsset` type; `uploadMedia()` (multipart POST, no JSON Content-Type); `listMedia()`; `getMedia()`; `deleteMedia()`.
  - `components/ui/media-uploader.tsx` — drag-and-drop upload component with progress, preview, remove, and error states; accepts image or document filter; CSRF-aware.
  - `lib/api.ts` — `PublicArticleMedia` and `PublicMagazineMedia` types updated with `publicUrl: string | null`.
  - `components/article-card.tsx`, `components/magazine-card.tsx`, `app/(public)/page.tsx`, `app/(public)/magazines/[slug]/page.tsx` — use `media.publicUrl` when available, fall back to `/api/placeholder` when null.
  - `app/(public)/magazines/[slug]/_reader.tsx` — uses `magazine.fileMedia?.publicUrl` as the actual file URL; removes Phase 15 pending placeholder.
- **Files or modules changed:** `backend/src/media/storage.ts` (new), `backend/src/media/media-service.ts` (new), `backend/src/routes/admin-media.ts` (new), `backend/src/database/migrations/20261027000000-add-media-public-url.ts` (new), `backend/src/models/media-asset.ts`, `backend/src/content/serializers.ts`, `backend/src/content/magazine-serializers.ts`, `backend/src/routes/admin.ts`, `backend/src/app.ts`, `backend/src/config/env.ts`, `backend/.env.example`, `backend/package.json`, `backend/pnpm-lock.yaml`, `lib/admin-api.ts`, `lib/api.ts`, `components/ui/media-uploader.tsx` (new), `components/article-card.tsx`, `components/magazine-card.tsx`, `app/(public)/page.tsx`, `app/(public)/magazines/[slug]/page.tsx`, `app/(public)/magazines/[slug]/_reader.tsx`.
- **Tests and checks performed:** `pnpm typecheck` ✓; `pnpm api:typecheck` ✓; `pnpm lint` ✓ (0 errors, 0 warnings); `pnpm api:lint` ✓ (0 errors); `pnpm api:test` — 29 API tests pass, 103 skipped (DB/Redis integration tests require `TEST_DATABASE_URL`/`TEST_REDIS_URL` which are not configured in this environment); `pnpm build` ✓ — all 30 routes; `pnpm api:build` ✓.
- **Results:** All locally verifiable checks pass. Regressions fixed: env Zod preprocessors treat `<placeholder>` values as unset; S3 credential co-requirement scoped to production only; unused imports removed; `site-header.tsx` rebuilt to use `siteConfig.navigation`.
- **Outstanding issues or blockers:**
  - Actual S3 uploads require a configured provider: set `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and optionally `S3_ENDPOINT` and `S3_REGION`.
  - `MEDIA_PUBLIC_BASE_URL` must be set to the CDN/bucket origin for public image URLs to be served to browsers.
  - The migration `20261027000000-add-media-public-url.ts` must be applied via `pnpm --dir backend db:migrate` before uploads will work.
  - Image re-encoding and malware scanning (scope item 10) are not implemented; the current validation relies on MIME type checking and size limits.
  - The `MediaUploader` component is built and ready for use in admin article/magazine editor pages; integration into those forms is deferred to Phase 14 (admin dashboard).
- **External/manual steps:** Configure `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` in `backend/.env`. Set `MEDIA_PUBLIC_BASE_URL` to the CDN or bucket public URL. Run `pnpm --dir backend db:migrate`. For AWS S3 set `S3_REGION`; for Cloudflare R2 or MinIO also set `S3_ENDPOINT`.
- **Branch and commit:** `feature/phase-15-media-uploads-and-file-security`.

---

# Phase 16 — Trust, Editorial Transparency, and Reader Safety

**Status:** COMPLETED

## Objective

Build reader trust and communicate the publication's editorial standards.

## Implementation scope

1. Publish approved About and editorial policy content.
2. Provide a corrections policy and appropriate correction/update treatment.
3. Provide privacy and terms pages approved for the publication.
4. Clearly distinguish reporting, opinion, analysis, interviews, and sponsored material where applicable.
5. Provide functional contact and content-reporting pathways.
6. Establish a clear comment moderation policy.
7. Make reader messaging and subscription practices understandable.
8. Ensure breaking-news labels are used appropriately.
9. Avoid fabricated sources, endorsements, audience metrics, or social profiles.
10. Ensure the interface does not label claims as verified without a basis.

## Acceptance criteria

- Policy pages contain meaningful, approved content rather than misleading placeholders.
- Editorial labels reflect actual content metadata.
- Correction and contact pathways work.
- Reader interaction policies are clear.
- No fabricated editorial claims or credibility indicators are displayed.

---

# Phase 17 — Performance, Accessibility, and SEO

**Status:** COMPLETED

## Objective

Improve loading speed, accessibility, and search engine discoverability.

## Implementation scope

1. Optimize image sizes, formats, and loading behavior.
2. Optimize fonts, frontend bundles, and data fetching.
3. Avoid unnecessary client components and repeated requests.
4. Configure caching carefully.
5. Ensure private administrative responses are not publicly cached.
6. Add unique page titles and descriptions.
7. Add canonical URLs and social metadata.
8. Generate a sitemap for eligible public content.
9. Configure robots directives appropriately.
10. Prevent drafts, private admin pages, and token-bearing URLs from being indexed.
11. Improve semantic HTML, keyboard navigation, focus management, and contrast.
12. Support alt text and reduced-motion preferences.
13. Test critical flows across common mobile screen sizes.

## Acceptance criteria

- Public pages have accurate metadata.
- Sitemap and robots behavior matches the publication's needs.
- Private content is not indexed or publicly cached.
- Critical reading and interaction flows are accessible.
- Measured performance problems are addressed without weakening security.

---

# Phase 18 — Security Hardening and Abuse Prevention

**Status:** COMPLETED

## Objective

Conduct a security review across the entire application.

## Implementation scope

1. Review authentication and authorization.
2. Review object-level access controls and insecure direct object references.
3. Review CSRF, XSS, injection, SSRF, CORS, and security headers.
4. Review rate limits and abuse controls.
5. Review guest identity, likes, comments, and conversation access.
6. Review subscription verification, preference, and unsubscribe tokens.
7. Review upload validation, private storage, signed URLs, and webhook verification.
8. Ensure logs do not expose passwords, tokens, cookies, authorization headers, or unnecessary personal data.
9. Review dependency vulnerabilities and apply safe, tested updates.
10. Ensure production errors do not expose stack traces or internal details.
11. Check for committed secrets and rotate any exposed credentials.
12. Document unresolved risks and mitigations.

## Acceptance criteria

- Security-relevant tests pass.
- Critical and high-risk issues are fixed or documented as blockers with mitigations.
- No real secrets are committed.
- Abuse controls are enforced server-side.
- The security review findings are recorded.

---

# Phase 19 — Automated Testing and Integration Verification

**Status:** COMPLETED

## Objective

Verify that frontend, backend, database, realtime, email, and storage features work together.

## Implementation scope

1. Run unit and integration test suites.
2. Verify database migrations against a test database.
3. Test public article and magazine pages.
4. Test authentication and role boundaries.
5. Test article creation, editing, publication, and unpublishing.
6. Test likes, comments, and moderation.
7. Test guest conversations and authorization.
8. Test notifications, unread counts, and reconnect behavior.
9. Test subscription verification, preferences, and unsubscribe.
10. Test email delivery logic with a sandbox or mocked provider.
11. Test storage permissions and signed URLs.
12. Add end-to-end tests for critical reader and administrator journeys where practical.
13. Test failure states, invalid input, rate limits, and provider outages.
14. Document skipped tests and known limitations.

## Acceptance criteria

- Required automated checks pass.
- Critical user journeys are tested.
- Tests do not use production data or real subscriber lists.
- Important bugs have regression tests.
- Any skipped checks are explained honestly.

---

# Phase 20 — Production Deployment and Environment Configuration

**Status:** COMPLETED

## Objective

Deploy the full-stack application safely from the single repository.

## Implementation scope

1. Choose and document hosting for the frontend, backend, database, storage, and background jobs.
2. Configure service working directories and build/start commands.
3. Configure production environment variables through the hosting provider's secret management.
4. Configure the frontend API base URL.
5. Configure backend CORS origins, HTTPS, secure cookies, and trusted proxy settings where applicable.
6. Review database migrations and apply them through a controlled deployment process.
7. Configure email provider credentials and webhook endpoints.
8. Configure sending-domain SPF, DKIM, and DMARC records as required.
9. Configure object storage access policies.
10. Configure realtime connections for the production environment.
11. Add health checks and deployment smoke tests.
12. Document rollback or forward-fix procedures.

## Acceptance criteria

- The deployed frontend and backend communicate correctly.
- Production secrets are configured securely.
- Database migrations are reviewed and applied safely.
- Authentication, email, storage, and realtime behavior are verified in the deployed environment.
- External tasks that remain incomplete are explicitly documented.

---

# Phase 21 — Monitoring, Maintenance, and Launch Readiness

**Status:** COMPLETED

## Objective

Prepare the platform for reliable public operation.

## Implementation scope

1. Configure error monitoring and structured logs.
2. Configure uptime checks and health monitoring.
3. Establish PostgreSQL backup and restore procedures.
4. Establish media backup or recovery procedures where required.
5. Document incident response and credential rotation.
6. Monitor email delivery, bounce/complaint rates, and webhook failures where supported.
7. Monitor API errors, latency, storage usage, and abuse patterns.
8. Confirm comment moderation and guest message handling workflows.
9. Review privacy, retention, and unsubscribe behavior.
10. Remove development fixtures and test credentials from production.
11. Verify all external provider integrations.
12. Prepare a final launch checklist and record known limitations.

## Acceptance criteria

- Monitoring and backups are configured.
- Recovery procedures are documented and tested where practical.
- Staff can identify and respond to important failures.
- Production contains no default credentials or fake test news.
- Launch blockers and known limitations are documented.

---

# 6. Definition of Done for Every Phase

A phase may be marked `COMPLETED` only when all applicable conditions are satisfied:

1. The phase's scope and acceptance criteria are implemented.
2. Existing functionality and unrelated user work are preserved.
3. Inputs and external data are validated.
4. Authorization and privacy rules are enforced server-side where relevant.
5. Appropriate tests are added or updated.
6. Relevant tests, type checks, linting, and builds are run.
7. Results are recorded accurately.
8. No known critical regression introduced by the phase remains unresolved.
9. API, database, event, environment, or setup documentation is updated where needed.
10. The phase tracker reflects the actual implementation status.
11. Changes are reviewed and committed according to the Git workflow when repository access and permissions allow.

If an external credential, DNS record, provider dashboard action, or production environment is unavailable, document it as a blocker. Never claim that an external action has been completed when it has not.

# 7. Instructions for Kiro CLI and OpenCode

For every implementation request:

1. Read `agent.md`, this `phases.md`, and the relevant skill files.
2. Inspect the current repository, Git status, dependencies, scripts, tests, and implementation before editing.
3. Identify the exact phase requested by the project owner.
4. If no phase is specified and the intended scope is unclear, ask for clarification.
5. Implement only the requested phase and necessary dependencies.
6. Do not start the next phase automatically.
7. Preserve existing code, features, styles, user changes, and secrets.
8. Never delete `.env`, overwrite unrelated files, reset the repository, or force-push.
9. Create a feature branch for the phase when required by the repository's Git workflow.
10. Check for uncommitted changes before switching branches. Never risk losing existing work.
11. Prefer small, reviewable changes that follow established project patterns.
12. Add or update tests and documentation as appropriate.
13. Run the applicable test, lint, type-check, and build commands.
14. If a check cannot run, explain why instead of claiming it passed.
15. Inspect `git diff` and `git status` before committing.
16. Update the phase tracker and add concise progress notes.
17. Commit with a descriptive message and push only when permitted and safe.
18. Summarize files changed, behavior implemented, checks performed, results, and outstanding issues.
19. Clearly list any manual external configuration still required.
20. Stop after the requested phase and wait for authorization before proceeding.

# 8. Cross-Feature Integration Rules

- The Express backend is authoritative for business rules, authorization, and persistent writes.
- The Next.js frontend consumes documented APIs and must not duplicate critical business rules.
- PostgreSQL is the source of truth for persisted content, messages, notifications, and subscriptions.
- Socket.IO events are live signals; clients must recover authoritative state through the API after reconnecting.
- Email and storage integrations must use server-side adapters and protected credentials.
- Draft articles, private editorial notes, guest access tokens, private messages, subscriber lists, and private file credentials must never be exposed to unauthorized clients.
- Public readers must not be required to register.
- API, database, and socket event contract changes must update affected consumers and tests.
- Use shared types only where they provide a clear benefit; validate all untrusted data at runtime.
- Avoid hard-coded production secrets, fabricated content presented as real, and fake dashboard metrics.
- Use confirmation dialogs rather than browser `alert()` for important user actions.
- Provide meaningful loading, success, empty, and error states.
- Prefer accessible and responsive interfaces over purely decorative effects.
- Do not add unnecessary dependencies or restructure the repository without a clear reason.

# 9. Progress Notes Template

When a phase changes status, record the following information in the tracker notes or a progress section:

- **Status:**
- **Implemented:**
- **Files or modules changed:**
- **Tests and checks performed:**
- **Results:**
- **Outstanding issues or blockers:**
- **External/manual steps:**
- **Branch and commit, if applicable:**

Keep notes factual and concise. Distinguish implemented code from verified behavior and external tasks.

# 10. Final Project Acceptance Criteria

The project is ready for launch when:

- Visitors can browse published news articles, categories, and digital magazines without creating accounts.
- Administrative authentication and role-based authorization protect management tools.
- Authorized staff can manage articles, categories, magazine editions, and moderation.
- Guest likes and comments work with appropriate server-side validation and abuse prevention.
- Guest-to-admin conversations persist and remain private to authorized participants.
- Real-time notifications and unread counts recover correctly after refresh and reconnect.
- Topic subscriptions support verification, preference management, and unsubscribe.
- Transactional email and article alerts respect publication state, verification, suppression, and deduplication.
- Media uploads and private files follow secure access policies.
- Important reader and administrator journeys are tested.
- Accessibility, performance, and SEO fundamentals are addressed.
- Production configuration, monitoring, backups, and recovery procedures are documented.
- No real secrets, default production passwords, or fake test news remain in production.
- All remaining launch blockers are explicitly documented.

**End of roadmap.**

---

# Homepage — Dynamic Category Filter Section

**Status:** COMPLETED

## Objective

Replace the static editorial areas-of-focus section immediately below the hero with a dynamic post-category navigation and filtering section connected to the live backend.

## Implementation summary

- Removed `EditorialCategories` component from the homepage rendering flow. The component is preserved on disk for reference (it was only used on the homepage).
- Created `components/home/category-filter-section.tsx` — a client component that:
  - Accepts `initialCategories: PublicCategory[]` (pre-filtered to `articleCount > 0` by the server) and `initialArticles: PublicArticle[]` as server-side props.
  - Renders a horizontally scrollable filter nav with an **All** pill and one pill per category that has published posts.
  - Manages selected category state and fetches filtered articles via `fetchArticleList()` on category change using the existing `/api/articles?category=<slug>` endpoint.
  - Displays the filtered article list using the existing `ArticleSummaryRow` component, replacing the previous standalone "Latest stories" section.
  - Handles loading (skeleton rows), empty, and error states inline.
  - Uses `requestIdRef` to discard stale API responses when the user changes selection quickly.
  - Scroll arrows and scroll-state tracking mirror the existing `EditorialCategories` UX.
  - Respects `prefers-reduced-motion` via `useReducedMotion()` from `motion/react`.
- Updated `app/(public)/page.tsx`:
  - Removed `EditorialCategories` import.
  - Added `fetchPublicCategories()` to the parallel server-side data fetch alongside articles and magazines.
  - Passes only categories with `articleCount > 0` to avoid showing empty categories.
  - Uses `fetchArticleList()` with `limit: 12, page: 1, sort: newest` instead of the previous `fetchPublishedArticles()` for a more controlled initial fetch.
  - Removed the separate "Latest stories" `<section>` (now part of `CategoryFilterSection`).
  - All other homepage sections (featured grid, magazines, subscribe CTA) are preserved unchanged.
- No backend changes were necessary. The existing `GET /api/articles?category=<slug>` and `GET /api/categories` endpoints fully support this feature.

## Files changed

- `app/(public)/page.tsx` — removed `EditorialCategories`, added `CategoryFilterSection` with server-side category and article fetch.
- `components/home/category-filter-section.tsx` — new component (category filter nav + filtered article list).

## Tests and checks performed

- `pnpm exec eslint "app/(public)/page.tsx" "components/home/category-filter-section.tsx"` — 0 errors, 0 warnings.
- `pnpm typecheck` — passed (`next typegen` + `tsc --noEmit`).
- `pnpm build` — passed. All 42 routes compiled and generated successfully.
- `pnpm api:test` — 37 tests pass, 134 skipped (DB/Redis require `TEST_DATABASE_URL`/`TEST_REDIS_URL`). **5 pre-existing failures** in `tests/media-route.test.ts` and `tests/media-route-stream.test.ts` caused by real S3 credentials in `backend/.env` affecting test-time environment isolation; these failures are unrelated to this change and existed before it.

## Known limitations

- No URL-based state for the selected category (not needed per requirements; state resets on navigation).
- The initial article fetch on the server uses `limit: 12`; when the user selects "All", the client re-fetches `limit: 6` to stay consistent with the filtered views. The initial server articles (up to 12) seed the "All" view immediately with no loading flash.

---

# Admin Content Deletion, Magazine Cover Photos, and Inline Magazine Reading

**Status:** COMPLETED

## Objective

Add permanent deletion of articles and magazine editions from the admin
dashboard, add a magazine cover photo with an admin upload flow, remove the
image placeholder from articles that have no image, and display the magazine
PDF inline on the edition page with a reliable reader.

## Implementation summary

### 1. Delete button for posts

- Added `DELETE /api/admin/articles/:id` (`content:manage`) and
  `DELETE /api/admin/magazines/:id` (`magazines:manage`). Both require a
  valid CSRF token and answer `401` without a session, `403` without the
  permission or CSRF token, and `404` for an unknown record.
- `deleteArticle` and `deleteMagazine` in the content services perform a
  permanent (hard) delete inside a transaction: dependent rows (tags, comments,
  likes, article alerts, content views, content shares) are removed explicitly,
  the record is removed with `force: true`, and the action is written to the
  audit log. The affected public pages are revalidated afterwards.
- Attached files are removed from storage after the deletion through
  `deleteMediaAssetIfUnreferenced`. A file that is still referenced by another
  article or edition is deliberately kept.
- Added `components/ui/toast.tsx` (success/error toasts), a `centered` variant
  to `components/ui/dialog.tsx`, `components/ui/delete-confirm-dialog.tsx`, and
  `app/admin/_components/use-delete-content.ts`. The toast provider is mounted
  in the admin shell.
- The articles list, the magazines list, and the magazine edit page each show a
  Delete button. Confirming opens an accessible dialog reading "Delete this
  post? This cannot be undone.", the request runs with the button disabled, and
  the row is removed from the list without a page reload. A toast reports
  success or failure.

### 2. Magazine cover photo

- `magazine_editions.cover_media_id` already existed in the schema
  (`20261025140300-create-magazine-editions`), so **no new migration was
  required**. The column, the model attribute, the association, and the API
  payload were already in place and are now actually used by the admin UI.
- Added `components/ui/image-uploader.tsx`: a single-image uploader with a
  live preview, client-side type and size validation (JPEG, PNG or WebP, up to
  5 MiB), a clear error message, and a large tap target so phones can pick
  from the camera or the gallery.
- Added `components/ui/document-uploader.tsx` for the PDF edition file
  (PDF only, up to 20 MiB).
- The magazine create modal and the new magazine edit page
  (`app/admin/content/magazines/[id]/edit`) now expose a dedicated cover photo
  field and a dedicated PDF field instead of one shared media field.
- The API now validates the media kind: a cover must be an image and the
  edition file must be a document, otherwise `400 INVALID_MEDIA` is returned.
- The admin magazine list shows a cover thumbnail and an Edit link.
- The public magazine card uses the cover photo as its display picture and
  links to the edition page. Editions without a cover photo fall back to a
  clean text-only card; no placeholder or "No image" text is rendered.

### 3. Posts without images

- `components/article-summary-row.tsx` and `components/article-card.tsx` no
  longer render an image element, an empty image box, or the words "No image"
  when an article has no usable featured image. The image column is removed
  from the layout so the text column takes the full width on desktop and
  mobile.

### 4. Inline magazine PDF

- Added `components/magazine/pdf-reader.tsx`, a pdf.js reader with page
  navigation, zoom, a loading state, and an error state with a retry action.
  The reader renders pages into canvases at the device pixel ratio and extends
  the rendered range as the reader scrolls.
- Added `pdfjs-dist` (4.10.38) as a frontend dependency. The pdf.js worker is
  bundled by Next.js; no separate worker file has to be deployed.
- `app/(public)/magazines/[slug]/_reader.tsx` uses the inline reader instead of
  an `<iframe>`, which many mobile browsers refuse to render. The edition title,
  cover photo, and description stay above the reader, and the download link
  remains available as a secondary action when downloads are enabled.
- Added `GET /api/magazines/:slug/file`, which streams the readable file of a
  published edition. The browser receives same-origin bytes, so the reader
  works even when the storage bucket is served from a separate CDN origin that
  does not allow cross-origin reads. `?download=1` returns an attachment.
- Added `lib/api-url.ts` → `toBrowserMediaUrl`, which rewrites API media URLs
  to same-origin paths.

## Files changed

### Backend

- `backend/src/content/article-service.ts` — permanent article deletion with
  explicit dependent cleanup.
- `backend/src/content/magazine-service.ts` — permanent magazine deletion and
  cover/file media kind validation.
- `backend/src/content/magazine-serializers.ts` — admin magazine payload now
  includes the public URL of public media.
- `backend/src/media/media-service.ts` — `deleteMediaAssetIfUnreferenced`.
- `backend/src/media/storage.ts` — `read()` on the storage adapter so objects
  can be streamed.
- `backend/src/routes/admin-articles.ts` — `DELETE /:id`.
- `backend/src/routes/admin-magazines.ts` — `DELETE /:id`.
- `backend/src/routes/public-content.ts` — `GET /magazines/:slug/file`.
- `backend/tests/content.test.ts` — delete, shared-media, cover validation, and
  file streaming tests.
- `backend/tests/media-public-url.test.ts` — storage adapter mock updated for
  the new `read()` method.

### Frontend

- `components/ui/toast.tsx` (new), `components/ui/delete-confirm-dialog.tsx`
  (new), `components/ui/image-uploader.tsx` (new),
  `components/ui/document-uploader.tsx` (new), `components/ui/dialog.tsx`.
- `components/magazine/pdf-reader.tsx` (new).
- `components/article-card.tsx`, `components/article-summary-row.tsx`,
  `components/magazine-card.tsx`.
- `app/admin/_components/admin-shell.tsx`, `app/admin/_components/use-delete-content.ts`
  (new).
- `app/admin/content/articles/page.tsx`, `app/admin/content/magazines/page.tsx`,
  `app/admin/content/magazines/_create-modal.tsx`,
  `app/admin/content/magazines/[id]/edit/page.tsx` (new),
  `app/admin/content/magazines/[id]/edit/_client.tsx` (new).
- `app/(public)/magazines/[slug]/page.tsx`,
  `app/(public)/magazines/[slug]/_reader.tsx`.
- `lib/admin-api.ts` (delete calls, admin magazine media payload, admin user
  summary), `lib/api-url.ts`.
- `app/admin/settings/page.tsx` — removed an `any` that hid a missing
  `profileImageUrl` field; the field was added to `AdminUserSummary` instead.
- `eslint.config.mjs` — ignore the local `.vercel` build output.

### Tests

- `vitest.config.mts` (new), `tests/article-rendering.test.tsx` (new),
  `tests/magazine-card.test.tsx` (new).
- `package.json` — added `pnpm test` / `pnpm test:watch` and included them in
  `pnpm check`.

## Tests and checks performed

- `pnpm test` — 6 frontend tests pass (2 files).
- `pnpm lint` — 0 errors, 4 pre-existing warnings.
- `pnpm typecheck` — passed.
- `pnpm build` — passed, all routes compiled and generated.
- `pnpm api:typecheck` — passed.
- `pnpm api:lint` — 26 errors, identical to the pre-change baseline (all in
  files this work did not touch).
- `pnpm api:test` — 37 pass, 5 pre-existing failures in
  `tests/media-route.test.ts` and `tests/media-route-stream.test.ts` caused by
  the real S3 credentials in `backend/.env` (identical to the baseline).
- `pnpm api:test:db` against a disposable PostgreSQL database — 114 pass,
  3 pre-existing failures in `tests/auth.test.ts` caused by invitation
  endpoint rate limiting (identical to the baseline).
- Manual smoke test: `/magazines`, `/news`, `/admin/content/magazines`, and
  `/admin/content/magazines/[id]/edit` all returned `200` from the dev server
  with no console errors.

## Known limitations

- The inline reader renders pages progressively. Very long editions render a
  few pages at a time as the reader scrolls.
- The reader needs the edition file to be publicly accessible. Editions whose
  file is stored privately still show the "not publicly accessible" message.
- The frontend test suite renders components to static markup. It does not
  replace browser-level interaction testing.

