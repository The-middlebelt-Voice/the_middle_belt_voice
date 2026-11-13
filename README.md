# The Middle Belt Voice

The Middle Belt Voice is a digital news, public-affairs, blogging, and magazine
publishing platform focused on Nigeria's Middle Belt. The platform is being built
phase by phase from the roadmap in [`PHASES.md`](./PHASES.md).

Public readers browse content without creating accounts. Administrative staff
will use protected accounts for editorial management. The Express API is the
authoritative source for validation, authorization, and persistent writes.

## Current status

**Phase 15 — Media Uploads and File Security.**

Phases 1–14 established the backend, editorial management, public reading
experience, digital magazines, content discovery, anonymous reader interaction,
guest-to-admin messaging, real-time notifications, category-based email
subscriptions, transactional email and article alerts, and the frontend redesign.
Phase 15 adds secure media storage:

- S3-compatible object storage adapter supporting AWS S3, Cloudflare R2, MinIO,
  and other S3-compatible providers. Local disk fallback for development.
- Secure upload endpoint at `POST /api/admin/media` with multer multipart
  parsing, `media:manage` permission check, CSRF protection, MIME type
  validation (JPEG, PNG, WebP, GIF, AVIF, PDF), size limit, and SHA-256
  checksum.
- Safe server-generated object keys (`<kind>/<random-hex>/<sanitized-name>`)
  that never use client-supplied paths.
- Public URL stored on the `media_assets` record for publicly-accessible files.
  Private files use short-lived signed URLs generated on demand.
- Safety guard: media assets referenced by published articles or magazine
  editions cannot be deleted without explicit `force` flag.
- Local development: uploaded files served by Express at `/api/media/<key>`.
- Frontend `MediaUploader` component with drag-and-drop, preview, and error
  states, ready for integration into article and magazine editor forms.
- Public API responses now include `publicUrl` in `featuredMedia` and
  `coverMedia`/`fileMedia` so article cards, magazine cards, and the PDF reader
  display real images and files.

- A private messaging form on `/contact` that creates a persistent conversation
  without a reader account.
- Unguessable 90-day conversation access tokens. The raw token is returned only
  when the conversation is created, stored as a SHA-256 hash on the server, and
  kept in the reader's browser for returning to the conversation. It is never
  placed in a URL.
- A protected admin inbox at `/admin/messages` for readers with the
  `messages:manage` permission, with status filters, pagination, conversation
  history, read/unread tracking, replies, assignment on first reply, and
  confirmation before closing a conversation.
- Conversation states (`open`, `awaiting_response`, `closed`), persisted
  unread/read timestamps, duplicate-submission protection, and per-conversation
  access checks.
- Socket.IO live updates for authorized admins and guests, using session-cookie
  authentication for staff and conversation-token authorization for guests. The
  REST API and database remain the source of truth for message history.
- Rate limits for new conversations and guest messages, honeypot protection,
  strict message length limits, `no-store` responses, and CSRF protection for
  staff mutations.
- Message bodies are rendered as plain text and are not included in structured
  audit metadata or request logs.

Phase 9 continues to provide anonymous reader interaction:

- Article likes and unlikes backed by a server-issued, HttpOnly reader cookie;
  guest tokens are stored only as SHA-256 hashes.
- Optimistic like updates: the heart, label, and count respond immediately and
  reconcile with the authoritative API response, with rollback on failure.
- Duplicate-like prevention, accurate live counts, and concurrent-like handling
  through a unique database constraint.
- Anonymous comments with display-name and body validation, a hidden honeypot
  field, and duplicate-submission checks.
- Public-by-default comment visibility: newly submitted comments appear
  immediately. Only approved comments appear publicly; hidden, pending, and spam
  comments remain private.
- Protected comment moderation at `/admin/comments` with status filters,
  internal notes, hide/unhide/publish actions, spam marking, and permanent
  deletion.
- Separate rate limits for likes and comments, optional shared Redis-backed
  counters, `no-store` responses, and CSRF protection for administrative
  moderation actions.
- Comments are rendered as plain text, so submitted markup is never interpreted
  as HTML.
- Expired anonymous reader identities are removed by the existing maintenance
  cleanup, while published comments retain their content without the guest
  reference.

Phase 8 also helps readers find published content:

- Shareable `/search` page with content-type tabs, category, topic, and story
  format filters, sorting, loading/empty/error states, and mobile-friendly
  layouts.
- PostgreSQL full-text search across published article titles, excerpts, and
  body text, plus magazine titles and descriptions.
- Relevance, newest, and oldest ordering; pagination metadata and page limits
  validated by the API.
- `GET /api/articles`, `/api/magazines`, and `/api/tags` expose only published
  content. Draft, review, scheduled, and archived articles remain private.
- GIN search indexes added by migration for deployment.
- `/news` and category pages use server-side pagination; article tags link into
  filtered search results.
- Search is available from the primary navigation and footer.
- Integration tests cover search, filters, sorting, pagination, tag counts,
  invalid parameters, and draft exclusion.

Earlier phases also provide editorial management:

- Category creation, editing, reordering, archiving, and restoring.
- Article creation and editing with title, slug, excerpt, HTML body, byline,
  tags, featured media reference, SEO metadata, canonical URL, editorial notes,
  and source references.
- Full article lifecycle: draft → review → scheduled → published → archived.
- Scheduled publication: articles can be scheduled for a future date and the
  in-process scheduler publishes them automatically; an external CLI is also
  available.
- Public APIs that expose only published content and active categories; drafts,
  review, scheduled, and archived articles are never returned publicly.
- HTML body sanitization (script and event-attribute stripping) on every write
  and read.
- Duplicate slug prevention for both articles and categories.
- Audit records for all editorial actions including scheduler-triggered
  publication.
- On-demand Next.js cache revalidation after publication changes through a
  secured `/api/revalidate` route.
- Frontend admin content management at `/admin/content/articles` and
  `/admin/content/categories`.
- Magazine administration at `/admin/content/magazines` and
  `/admin/content/magazines/[id]/edit`, including cover photo and PDF uploads.
- Permanent deletion of articles and magazine editions from the admin
  dashboard, with a confirmation dialog, a success or error toast, and
  removal of the attached files from storage.

The public website shell includes:

- A public `(public)` route group with a shared responsive site frame.
- Header and desktop navigation, an accessible mobile-menu dialog, footer, and
  keyboard skip link.
- Homepage, News, Categories, Magazines, About, Contact, 404, error, and
  loading states.
- Editorial design tokens for the approved navy, gold, light-gray, charcoal,
  border, and breaking-news palette.
- Reusable buttons, cards, dialogs, form controls, skeletons, empty states,
  notices, headings, and page introductions.
- Unique page metadata, canonical paths, Open Graph defaults, and a site icon.
- Honest empty states with no invented stories, metrics, social profiles, or
  contact details.
- An optional approved public contact address and explicit unconfigured state.
- Static generation for the public informational routes.

Administrative foundations include:

- Next.js App Router, TypeScript, and Tailwind CSS v4 frontend.
- Express and TypeScript API with validated configuration.
- PostgreSQL connection management with Sequelize and reversible migrations.
- Administrator sign-in, sign-out, session expiry, and session revocation.
- Argon2id password hashing and opaque, hashed database-backed sessions.
- HttpOnly session cookies, per-session CSRF protection, and role permissions.
- Rate-limited login, password recovery, and password reset endpoints with
  generic responses and optional shared Redis-backed counters.
- Single-use, expiring, hashed password reset tokens and a trusted reset-link CLI.
- Administrator-only audit-log access and audit records for sensitive actions.
- An idempotent maintenance CLI for removing expired/revoked sessions,
  expired/used reset tokens, and expired guest identities.
- Protected administrative pages at `/admin`.
- An analytics-backed admin dashboard at `/admin` with publication counts,
  period traffic, engagement, and subscription summaries. The content
  analytics workspace at `/admin/analytics` adds view and engagement trend
  charts, newsletter subscriber growth and recent lifecycle activity, a
  metric-switchable Top 20 content ranking, category rankings, most-commented
  content, recent publication performance, and responsive loading, empty, and
  error states. The dashboard also includes a permission-filtered recent
  activity feed and editorial operations summary for drafts, scheduled
  content, pending comments, and detectable media issues.
- Database constraints, indexes, and integration tests against a disposable
  test database.
- Structured request logging, security headers, CORS allowlisting, request body
  limits, and graceful API shutdown.

Advanced analytics views and the remaining dashboard phases are tracked in
`adnvancePhases.md`. Email delivery for password recovery is pending the
email-subscription phase; use the trusted reset-link CLI in the meantime.
Editorial policy, corrections, privacy, and terms pages remain unpublished
until their content is approved.

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS v4 |
| API | Node.js, Express, TypeScript |
| Database | PostgreSQL, Sequelize, and Umzug migrations |
| Realtime | Socket.IO |
| PDF reading | pdf.js (`pdfjs-dist`) in the browser |
| Package manager | pnpm 10 |
| API tests | Vitest, Supertest, and PostgreSQL integration tests |
| Frontend tests | Vitest with `react-dom/server` rendering |

## Requirements

- Node.js 20.9 or newer (Node.js 20.20 is used locally).
- pnpm 10.
- PostgreSQL 16 or newer for database development and integration tests.
- Redis 7 or newer for shared rate limiting; optional for local single-process
  development and tests.

## Repository layout

```text
.
├── app/                  Next.js App Router pages, layout, and styles
│   ├── (public)/         Public site frame and informational routes
│   └── admin/            Administrative authentication, content, comments, and
│                         reader-message pages
├── components/
│   ├── layout/           Public frame, header, footer, and mobile navigation
│   └── ui/               Reusable buttons, cards, dialogs, and feedback states
├── lib/                  Site configuration, metadata, navigation, and API helpers
├── public/               Public static assets
├── backend/              Express TypeScript API
│   ├── src/
│   │   ├── auth/         Password, session, token, audit, and CLI modules
│   │   ├── config/       Environment validation and structured logger
│   │   ├── database/     Sequelize connection, migrator, CLI, and migrations
│   │   ├── errors/       Safe API error types
│   │   ├── messaging/    Guest conversations, authorization, and live delivery
│   │   ├── middleware/   Auth, CSRF, rate limits, logging, and errors
│   │   ├── models/       Sequelize models and associations
│   │   ├── routes/       API routes
│   │   ├── types/        Express request type augmentation
│   │   ├── app.ts        Express app construction
│   │   └── server.ts     HTTP listener and graceful shutdown
│   └── tests/            API, auth, configuration, and database tests
├── skills/               Implementation guidance for each feature area
├── AGENTS.md             Global engineering instructions
├── PHASES.md             Phase roadmap, acceptance criteria, and tracking
└── .env.example          Safe frontend environment placeholders
```

Frontend work lives in the repository root. All backend work lives under
`backend/`.

## Installation

Install frontend and API dependencies separately:

```bash
pnpm install
pnpm --dir backend install
```

## Environment configuration

Create local environment files from the safe examples only if they do not
already exist. Do not overwrite an existing environment file, and never commit
real credentials.

```bash
cp .env.example .env
# Only run this if backend/.env does not already exist:
cp backend/.env.example backend/.env
```

If a local `backend/.env` already exists, review it in place instead of
overwriting it. Local environment files are excluded from Git.

### Frontend variables

| Variable | Purpose | Example |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Absolute API base used by Server Components (legacy `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_API_BASE` are accepted) | `http://localhost:4000/api` |
| `API_PROXY_TARGET` | Server-only origin that the Next.js `/api` rewrite proxies to | `https://the-middle-belt-voice.onrender.com` |
| `NEXT_PUBLIC_SITE_URL` | Canonical public site origin | `http://localhost:3000` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional approved public contact address for `/contact` | Leave unset until approved |

Browser requests always use the same-origin `/api` path so reader cookies stay
same-site and the frontend never depends on cross-origin CORS. Server
Components cannot fetch a relative URL, so they use `NEXT_PUBLIC_API_URL` or
`API_PROXY_TARGET` as an absolute fallback. Both values are normalized, so the
`/api` suffix and trailing slash are optional.

Only values prefixed with `NEXT_PUBLIC_` may be exposed to the browser. Never
put backend secrets in those variables. Set `NEXT_PUBLIC_SITE_URL` to the real
public origin before a production build so canonical and Open Graph URLs are
correct. The public contact page is statically rendered; after setting an
approved `NEXT_PUBLIC_CONTACT_EMAIL`, rebuild the frontend. When it is unset,
`/contact` shows an explicit unconfigured state rather than invented details.

### API variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `4000` | API listener port |
| `API_PREFIX` | No | `/api` | Route prefix for API endpoints |
| `CORS_ORIGINS` | In production | `http://localhost:3000` in development | Allowed frontend origins, separated by commas, pipes, semicolons, or whitespace |
| `LOG_LEVEL` | No | `info` | `fatal`, `error`, `warn`, `info`, `debug`, `trace`, or `silent` |
| `REQUEST_BODY_LIMIT` | No | `1mb` | Maximum JSON or URL-encoded request body |
| `SHUTDOWN_TIMEOUT_MS` | No | `10000` | Graceful shutdown timeout |
| `DATABASE_URL` | In production | None in development | PostgreSQL connection URL |
| `DATABASE_SSL` | No | `false` | Set to `true` when the database requires TLS |
| `DATABASE_SSL_CA` | No | None | PEM certificate for a private database certificate authority |
| `AUTH_SESSION_TTL_MINUTES` | No | `480` | Absolute administrative session lifetime in minutes |
| `AUTH_RESET_TOKEN_TTL_MINUTES` | No | `30` | Password reset token lifetime in minutes |
| `AUTH_COOKIE_SAMESITE` | No | `lax` | `lax`, `strict`, or `none`; `none` requires HTTPS |
| `TRUST_PROXY_HOPS` | No | `0` | Trusted reverse-proxy hops for client IP detection |
| `REDIS_URL` | In production | None in development | Shared Redis rate-limit URL; use `rediss://` when TLS is required |
| `TEST_DATABASE_URL` | No | None | Disposable test database URL; its name must contain `test` |
| `TEST_REDIS_URL` | No | None | Disposable Redis URL for rate-limit integration tests |
| `EMAIL_SMTP_URL` | No | None | SMTP connection URL for the transactional email provider (e.g. `smtp://user:pass@host:587`). Optional when using Brevo. |
| `BREVO_API_KEY` | No | None | Brevo transactional email API key. Takes priority over SMTP when set. |
| `EMAIL_FROM` | Required with `EMAIL_SMTP_URL` or `BREVO_API_KEY` | None | Verified sender address used in the `From` header (e.g. `"The Middle Belt Voice <noreply@example.com>"`). |
| `EMAIL_SITE_BASE_URL` | No | First `CORS_ORIGINS` entry | Public website base URL used to build links in email templates (e.g. `https://www.example.com`). |
| `EMAIL_WEBHOOK_SECRET` | No | None | HMAC-SHA256 secret (min 32 chars) for verifying incoming email-provider webhook payloads. When unset the `/api/webhooks/email` endpoint returns 501. |
| `S3_ENDPOINT` | No | None | S3-compatible API endpoint for non-AWS providers (e.g. Cloudflare R2, MinIO). Leave unset for AWS S3. |
| `S3_REGION` | No | `us-east-1` | AWS region or `auto` for Cloudflare R2. |
| `S3_BUCKET` | In production with uploads | None | S3 bucket name for all media uploads. When unset, files are stored on local disk under `storage/`. |
| `S3_ACCESS_KEY_ID` | When `S3_BUCKET` is set | None | S3-compatible access key ID. Never logged or exposed. |
| `S3_SECRET_ACCESS_KEY` | When `S3_BUCKET` is set | None | S3-compatible secret access key. Never logged or exposed. |
| `MEDIA_MAX_BYTES` | No | `20971520` (20 MiB) | Maximum upload size in bytes. Hard cap is 100 MiB. |
| `MEDIA_PUBLIC_BASE_URL` | No | API origin `/api/media` | Base public URL for publicly-accessible media assets. Set to CDN or bucket public URL in production. |

API environment values are validated at startup. Invalid configuration stops the
process with a safe error message that does not echo secret values. Database and
Redis URLs are never logged.

## Database development

Create separate development and test databases. The test database name must
contain `test` because the integration test runner refuses to reset a database
whose name does not include it.

```bash
createdb middle_belt_voice
createdb middle_belt_voice_test
```

Set `DATABASE_URL` in the existing `backend/.env` file. Use `DATABASE_SSL=true`
only when the database server requires TLS. If the server uses a private
certificate authority, also set `DATABASE_SSL_CA` to its PEM certificate. The
test database is supplied through `TEST_DATABASE_URL` when running integration
tests.

Apply migrations and inspect their status from the `backend/` directory:

```bash
pnpm db:migrate
pnpm db:migrate:status
```

Revert the most recently applied migration when needed in local development:

```bash
pnpm db:migrate:undo
```

After building the API, apply migrations from compiled output for deployment:

```bash
pnpm build
pnpm db:migrate:deploy
```

Migrations live in `backend/src/database/migrations/`. Do not edit a migration
that has already been applied in a shared environment. Never run a reset against
a production or unknown database.

### Applying to a shared database

Before applying migrations to staging, production, or any database whose safety
is uncertain:

1. Confirm the target environment and obtain explicit approval.
2. Take a managed snapshot or `pg_dump` backup and record its location.
3. Run `pnpm db:migrate:status` and review every pending migration.
4. Apply with `pnpm db:migrate` (or `pnpm db:migrate:deploy` after a build).
5. Re-run `pnpm db:migrate:status` and verify the expected tables and indexes.
6. Create the initial administrator only after the migration succeeds.

Do not use `db:migrate:undo`, reset commands, or destructive SQL against a shared
database. If a deployed migration is wrong, prefer a new forward-fix migration.

Run database integration tests against a disposable database:

```bash
TEST_DATABASE_URL=postgresql://user:password@localhost:5432/middle_belt_voice_test pnpm --dir backend test:db
```

The integration tests run all migrations down and up, then verify required
tables, relationships, uniqueness, cascades, check constraints, transaction
rollback behavior, login/logout, session expiry and revocation, CSRF rejection,
role boundaries, password reset single use, token hashing, rate limits, expired
authentication-record cleanup, anonymous likes, comment moderation, guest
privacy, XSS-as-text handling, duplicate prevention, interaction rate limits,
guest conversation persistence and token isolation, staff inbox authorization,
read/unread state, conversation status changes, Socket.IO room authorization and
reconnects, and messaging rate limits. They are skipped by the normal API test
command when `TEST_DATABASE_URL` is not set.

## Shared rate limiting

Login, password recovery, password reset, article-like, comment, new guest
conversation, and guest message endpoints use per-process memory counters when
`REDIS_URL` is unset outside production.
Set `REDIS_URL` to a shared Redis instance to keep counters consistent across
API processes and restarts. The API requires `REDIS_URL` in production and
refuses to start if the Redis connection cannot be established. If Redis becomes
unavailable while running, protected requests fail closed rather than bypassing
the limits. Likes allow 120 requests per ten minutes per client; comments allow
12 submissions per fifteen minutes per client; new guest conversations allow 5
per hour per client; guest messages and read updates allow 20 per fifteen minutes
per client.

Run the Redis integration tests against a disposable Redis instance:

```bash
TEST_REDIS_URL=redis://localhost:6379 pnpm --dir backend test:redis
```

The tests verify shared counters across separate Redis clients, fail-closed
behavior after the connection closes, and safe startup failure. They are skipped
by the normal API test command when `TEST_REDIS_URL` is not set. The normal test
scripts set both `REDIS_URL=` and `TEST_REDIS_URL=` so a configured application
Redis or stale test Redis is never contacted during the routine test flow. The
dedicated Redis command rejects a `TEST_REDIS_URL` that is identical to the
application `REDIS_URL`.

## Transactional email

The API uses a provider-agnostic email adapter. Configure either `BREVO_API_KEY`
and `EMAIL_FROM`, or `EMAIL_SMTP_URL` and `EMAIL_FROM`, to enable delivery.
Brevo uses HTTPS and takes priority when both providers are configured. With
neither provider configured, the adapter runs in **no-op mode** for local
development and tests; messages are logged but never sent.

```bash
# backend/.env — development example using Mailtrap sandbox
EMAIL_SMTP_URL=smtp://username:password@sandbox.smtp.mailtrap.io:2525
EMAIL_FROM=The Middle Belt Voice <noreply@example.com>
EMAIL_SITE_BASE_URL=http://localhost:3000
# Or use Brevo instead of SMTP:
# BREVO_API_KEY=replace-with-brevo-api-key
```

### Email types

| Email | Triggered by |
| --- | --- |
| Verification | `POST /api/subscribe` (production only; dev returns raw token in response) |
| Manage-preferences | `GET /api/subscribe/verify` after successful verification |
| Article alert | Article published via scheduler or admin publish action |
| Administrator invitation | An authorized administrator with `staff:manage` permission invites a new administrator |

Administrator invitations require a configured email provider; the API rejects
the request when delivery is not configured or the provider does not accept the
message. Each invitation token is stored only as a hash, expires after 24 hours,
and can create one account. Configure `EMAIL_SITE_BASE_URL` to the public
production origin so invitation links target the production site. Apply the
`20261103090000-create-admin-invitations` migration through the normal migration
deployment process before enabling invitations.

### Article alerts

When an article is published, `sendArticleAlerts` fans out emails to all active
subscribers of the article's category. Deduplication uses the
`article_alerts_sent` table (unique `(article_id, subscription_id)` constraint)
so retries never cause duplicate sends. Each subscriber receives their own
manage-preferences and unsubscribe links containing fresh tokens.

### Webhook events

The endpoint `POST /api/webhooks/email` processes provider events. Set
`EMAIL_WEBHOOK_SECRET` (min 32 chars) to enable it. Requests must carry an
`X-Email-Signature: <sha256-hex>` header containing an HMAC-SHA256 of the raw
body signed with the secret.

Supported event types (sent as JSON `{ "type": "...", "email": "..." }`):

| Type | Action |
| --- | --- |
| `bounce` | Add to `email_suppressions`, mark subscription `unsubscribed` |
| `complaint` | Add to `email_suppressions`, mark subscription `unsubscribed` |
| `unsubscribe` | Add to `email_suppressions`, mark subscription `unsubscribed` |
| `delivery` | Logged only, no database change |

### SPF, DKIM, and DMARC

Configure your sending domain DNS records before using a live provider:

- **SPF** — add a `TXT` record to your domain authorising your provider's mail
  servers to send on your behalf (e.g. `v=spf1 include:sendgrid.net ~all`).
- **DKIM** — add the CNAME or `TXT` records supplied by your provider under
  `<selector>._domainkey.yourdomain.com`.
- **DMARC** — add `_dmarc.yourdomain.com TXT "v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com"`.

These records are required for reliable inbox delivery. Consult your provider's
documentation for the exact values. Do not commit provider API keys or secrets.

## Public website

Public routes live under `app/(public)/` and share the site frame in
`components/layout/public-frame.tsx`. The current public routes are:

| Route | Purpose |
| --- | --- |
| `/` | Publication homepage with latest articles feed |
| `/news` | Published news and reporting index with pagination |
| `/news/[slug]` | Individual article reading page |
| `/categories` | Public topic/category index with article counts |
| `/categories/[slug]` | Category landing with article listing |
| `/magazines` | Digital magazine edition index |
| `/magazines/[slug]` | Individual magazine edition detail and reader |
| `/about` | Publication purpose, coverage, and editorial approach |
| `/contact` | Approved public contact channel and private guest messaging |

The shared design tokens are defined in `app/globals.css`. Article body
typography uses the `.prose-article` CSS class. Public components belong in
`components/`, while site configuration, metadata, navigation, and
contact helpers live in `lib/`. Server-side public API helpers for articles and
categories live in `lib/api.ts`; browser interaction calls for likes and comments
live in `lib/reader-api.ts` so client components do not import server-only cache
helpers.

### Article cards without a featured image

Articles are published without a featured image as well as with one. When an
article has no usable image, the card and the summary row render text only:
there is no `<img>` element, no empty image box, and no placeholder copy. The
image column is removed from the layout entirely so no blank gap is left on
desktop or mobile.

### Magazine editions

A magazine edition is stored with an optional cover photo (`cover_media_id`)
and a readable file (`file_media_id`). The cover photo is an image (JPEG, PNG
or WebP) and the edition file is a PDF document; the API rejects a mismatch
with `400 INVALID_MEDIA`.

The edition detail page shows the title, cover photo, and description above an
inline reader. The reader is powered by `pdfjs-dist` and renders the document
with pdf.js rather than delegating to an `<iframe>`, because many mobile
browsers refuse to display a PDF in a frame and download it instead. The reader
supports page navigation and zoom, has loading and error states, and stays
usable on phones. A secondary download link is shown when the edition has
downloads enabled.

The public magazine listing uses the cover photo as the card image and links
to the edition page. Editions without a cover photo fall back to a text-only
card.

The homepage and index pages deliberately use honest empty states because no
editorial content has been published yet. Do not add invented headlines, dates,
statistics, social profiles, contact details, or publication claims to fill
space. Editorial policy, corrections, privacy, and terms routes should only be
added after their content is approved. The footer states that these pages are
pending rather than linking to empty placeholders.

To verify the public shell locally:

```bash
pnpm build
pnpm start
```

Check `/`, `/news`, `/categories`, `/magazines`, `/about`, `/contact`, and an
unknown route at phone, tablet, and desktop widths. Use Tab to confirm the skip
link and visible focus, open the mobile menu with Enter or Space, move through
its links with Tab, and close it with Escape to confirm focus returns to the
menu button. The public routes are statically generated; canonical URLs use
`NEXT_PUBLIC_SITE_URL`.

## Development

Run the frontend and API in separate terminals.

```bash
# Terminal 1 - Next.js at http://localhost:3000
pnpm dev

# Terminal 2 - Express API at http://localhost:4000
pnpm api:dev
```

Create the initial administrator after migrations. The command masks password
input in an interactive terminal:

```bash
pnpm --dir backend admin:create
```

For controlled automation, provide a JSON object with `email`, `displayName`,
and `password` on standard input instead. Never put the password in shell
arguments or committed files:

```bash
pnpm --dir backend admin:create < /secure/path/administrator.json
```

Open `http://localhost:3000/admin/login` to sign in. Password recovery email
delivery is not configured until the email phase. Generate a one-time reset link
from a trusted terminal instead:

```bash
pnpm --dir backend admin:reset-link admin@example.com
```

The generated link points at the frontend origin from `CORS_ORIGINS`. The reset
token is carried in the URL fragment, which browsers do not send to servers, and
the reset page removes it from the address bar immediately.

Remove expired or revoked administrator sessions, expired or used password reset
tokens, and expired anonymous reader identities with the maintenance CLI:

```bash
pnpm --dir backend auth:cleanup
```

The command is idempotent, runs in a transaction, and prints only deletion
counts. Published comments are retained with their guest reference cleared.
The API does not start a scheduler, so invoke the command from the deployment
platform's scheduler or a trusted cron job. Use
`pnpm --dir backend auth:cleanup:deploy` after building for a compiled runtime.
Running it more often than daily is unnecessary for the default eight-hour
session lifetime.

Publish any scheduled articles that are due immediately from the command line
(useful for deployment platforms that provide external schedulers):

```bash
pnpm --dir backend content:publish-due
```

Use `pnpm --dir backend content:publish-due:deploy` after building for a
compiled runtime. In most deployments, the in-process scheduler handles
publication automatically according to `CONTENT_PUBLISH_INTERVAL_MS`. Set that
variable to `0` if you prefer the external CLI via a cron job.

Check the API health endpoint:

```bash
curl -i http://localhost:4000/api/health
```

Expected response body:

```json
{
  "status": "ok",
  "service": "the-middle-belt-voice-api",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

The endpoint is public and intentionally does not expose configuration,
database details, dependency versions, or stack traces. Every response includes
an `X-Request-Id` header. A valid incoming `X-Request-Id` is preserved; otherwise
a UUID is generated.

## Scripts

### Root (frontend)

| Command | Description |
| --- | --- |
| `pnpm dev` | Start Next.js development server |
| `pnpm build` | Production frontend build |
| `pnpm start` | Start the production frontend server |
| `pnpm lint` | Lint the Next.js application |
| `pnpm typecheck` | Generate Next.js types and run TypeScript checks |
| `pnpm test` | Run the frontend component tests |
| `pnpm test:watch` | Run the frontend component tests in watch mode |
| `pnpm api:dev` | Start the API in watch mode |
| `pnpm api:build` | Compile the API to `backend/dist` |
| `pnpm api:start` | Start the compiled API |
| `pnpm api:test` | Run API tests without the optional database suite |
| `pnpm api:test:db` | Run database integration tests using `TEST_DATABASE_URL` |
| `pnpm api:test:redis` | Run Redis integration tests using `TEST_REDIS_URL` |
| `pnpm api:typecheck` | Type-check the API |
| `pnpm api:lint` | Lint the API |
| `pnpm check` | Run all frontend and API validation and builds |

### API

```bash
cd backend
pnpm dev
pnpm build
pnpm start
pnpm test
pnpm test:db
pnpm test:redis
pnpm typecheck
pnpm lint
pnpm db:migrate
pnpm db:migrate:status
pnpm db:migrate:undo
pnpm db:migrate:deploy
pnpm admin:create
pnpm admin:reset-link <administrator-email>
pnpm auth:cleanup
pnpm auth:cleanup:deploy
pnpm content:publish-due
pnpm content:publish-due:deploy
```

Run the full validation suite from the repository root:

```bash
pnpm check
```

The suite runs frontend type generation and type checking, frontend linting,
frontend component tests, API type checking, API linting, API tests, the
production frontend build, and the API build. Database integration tests
require a disposable PostgreSQL database and are run separately with
`TEST_DATABASE_URL`. Redis rate-limit integration tests require
`TEST_REDIS_URL` and are also run separately. External-provider checks are not
yet part of the default validation suite.

## API conventions

- JSON errors use a consistent shape:

  ```json
  {
    "error": {
      "code": "NOT_FOUND",
      "message": "The requested resource was not found.",
      "requestId": "4f2c5b74-..."
    }
  }
  ```

- Unexpected server errors return a generic `INTERNAL_SERVER_ERROR` response;
  details are logged server-side only.
- Malformed JSON returns `400 INVALID_JSON`.
- Oversized request bodies return `413 PAYLOAD_TOO_LARGE`.
- CORS only reflects approved origins from `CORS_ORIGINS`.
- `helmet` security headers and `X-Content-Type-Options: nosniff` are enabled.
- Administrative authentication endpoints live under `/api/admin/auth`:
  `POST /login`, `POST /logout`, `POST /logout-all`, `GET /me`,
  `POST /password/forgot`, and `POST /password/reset`.
- `GET /api/admin/audit-logs` is restricted to the `audit:read` permission.
- Admin dashboard endpoints live under `/api/admin/dashboard` and require an
  authenticated administrator plus `Cache-Control: no-store`:
  `GET /activity?limit=1..30` and `GET /operations`.
  - The dashboard requests the latest 12 activity items; the API accepts a
    maximum limit of 30. Activity is not cursor-paginated or date-filtered.
  - Activity merges persisted audit events with comment submissions, uses
    stored timestamps, and filters each item against the administrator's role
    permissions. It does not expose comment bodies, subscriber emails, guest
    identifiers, or message contents.
  - Operations is section-filtered by permission and reports drafts, scheduled
    articles and overdue schedules, pending comments, and reliably detectable
    media issues. Failed background-job counts are not reported because
    publication scheduling is currently in-process and does not persist
    attempts.
- Anonymous reader interaction endpoints live under `/api/articles/:slug`:
  `GET /interactions?page=&limit=`, `POST /likes`, `DELETE /likes`, and
  `POST /comments`. They return `Cache-Control: no-store` and `Vary: Cookie`.
  Successful comment submissions return the saved public comment so the client
  can insert it immediately without a page reload.
- `GET /api/magazines/:slug/file` streams the readable file of a published
  magazine edition. The endpoint requires a published edition with a publicly
  accessible file and returns `404` otherwise. The inline reader uses it so the
  browser receives same-origin bytes; storage buckets are usually served from a
  separate CDN origin that does not allow cross-origin reads. Add
  `?download=1` to receive the file as an attachment instead of inline.
- `DELETE /api/admin/articles/:id` and `DELETE /api/admin/magazines/:id`
  permanently delete an article or a magazine edition. They require an
  authenticated administrator with `content:manage` (articles) or
  `magazines:manage` (magazines) plus a valid CSRF token, and answer `401`
  without a session, `403` without the permission or CSRF token, and `404`
  when the record does not exist.
  - The deletion is permanent. Rows that reference the record — tags, comments,
    likes, article alerts, content views, and content shares — are removed with
    it, and the deletion is written to the audit log.
  - The attached featured image, cover photo, and PDF file are removed from
    storage once nothing else references them. A file that is still used by
    another article or edition is left in place.
- Admin analytics endpoints live under `/api/admin/analytics` and require the
  `content:manage` permission plus `Cache-Control: no-store`:
  `GET /overview`, `GET /timeseries`, `GET /top-content`,
  `GET /categories`, `GET /recent-content`, and
  `GET /content/:contentType/:id`.
  - Period filters accept either `days=1..365` or an end-exclusive
    `start`/`end` range of at most 731 days. `granularity=day|week|month` is
    optional; time-series buckets are UTC.
  - Rankings accept `metric=views|likes|comments|shares|engagement|engagement_rate`,
    `contentType=all|article|magazine`, `page`, and `limit`. Magazines have no
    likes or comments and are ranked by shares for engagement metrics. Ranking
    entries include publication date and, for articles, the primary category.
  - Categories accept
    `sort=views|engagement|comments|likes|shares|published_articles|new_articles|name`,
    `page`, and `limit`. Category totals use each article's primary category,
    so multi-category content is counted once.
  - Recent content accepts `limit=1..20` and returns articles and magazines
    published within the selected period, newest first, with period views,
    likes, comments, shares, engagement actions, and engagement rate.
  - Individual content analytics accept `GET /content/article|magazine/:id`
    with the same period filters. The response includes publication context,
    views, likes, approved comments, shares, engagement actions, engagement
    rate, previous-period comparisons, granularity-aligned time-series
    buckets, shares by platform, and category performance for articles.
    Dashboard ranking and recent-content links open this view with the active
    period preserved.
  - The overview subscription summary includes total, active, pending,
    unsubscribed, period new/unsubscribed/net, active-at-period-start,
    active change, and active growth rate. Growth rate is `null` when no
    active subscriber existed at the start of the comparison period.
  - Subscription time-series points include new records, verified records,
    unsubscribed records, net records, and the active subscriber count at the
    end of each UTC bucket.
  - `GET /api/admin/subscriptions/activity?limit=1..20` requires the
    `subscriptions:read` permission and returns recent subscription audit
    events with masked email addresses only.
  - Only currently eligible published content is included in rankings,
    category engagement, and recent-content results. Views, likes, comments,
    and shares are aggregated in PostgreSQL rather than loaded into
    application memory.
- Comment moderation endpoints live under `/api/admin/comments`:
  `GET /?status=&limit=&offset=`, `PATCH /:id`, and `DELETE /:id`. They require
  the `comments:moderate` permission; mutations require CSRF protection.
- Guest conversation endpoints live under `/api/messages`: `POST /` creates a
  conversation and returns its one-time access token; `GET /:id`,
  `POST /:id/messages`, and `POST /:id/read` require
  `Authorization: Bearer <conversation-token>` and return `no-store` responses.
- Staff messaging endpoints live under `/api/admin/messages`: `GET /` lists
  conversations with status, limit, and offset; `GET /:id` returns the history;
  `POST /:id/read`, `POST /:id/messages`, and `PATCH /:id` handle reads, replies,
  and status changes. They require the `messages:manage` permission, and
  mutations require CSRF protection.
- Socket.IO connects directly to the API origin derived from
  `NEXT_PUBLIC_API_URL`, because the Next.js rewrite proxy does not forward
  WebSocket upgrades. Keep that variable set in every frontend deployment. Staff sockets
  authenticate with the HttpOnly admin session cookie and automatically join the
  authorized admin inbox room. Guests join a conversation room only after the
  server verifies the conversation token. Supported events are
  `conversation:subscribe`, `conversation:unsubscribe`,
  `conversation:subscribed`, `conversation:message`, `conversation:updated`,
  `conversation:read`, `conversation:inbox`, and `conversation:error`.
- Credential and recovery mutations require JSON, state-changing authenticated
  requests require a matching `X-CSRF-Token` header and CSRF cookie, and auth
  responses use `Cache-Control: no-store`.

## Security notes

- `.env` files and all variants except `.env.example` are ignored by Git.
- The Express app does not expose `X-Powered-By`.
- Request logs contain request IDs, methods, URL paths without query strings,
  and status codes only. Authorization and cookie headers are redacted if they
  appear in log records.
- Request bodies are limited and parsed as JSON or URL-encoded data only.
- CORS is an explicit allowlist; unapproved browser origins receive no CORS
  grant.
- The API validates environment values before accepting traffic.
- Database URLs are validated but never echoed in errors or logs.
- Guest tokens, subscription tokens, administrative session tokens, CSRF
  tokens, and password reset tokens are stored as SHA-256 hashes, not raw
  credentials.
- Administrative passwords use Argon2id. Login and recovery responses do not
  disclose whether an email belongs to an account.
- Session cookies are HttpOnly and SameSite-protected; CSRF cookies are readable
  only so the browser client can return the double-submit token. Cookies become
  `Secure` in production.
- Login, password recovery, and password reset endpoints are rate-limited.
  With `REDIS_URL` set, counters are shared across API instances and restarts;
  production startup requires Redis. Without it in development or tests, the
  store is in-process. Redis store errors fail closed. These limits reduce
  online abuse but are not a substitute for account lockout monitoring,
  network-level controls, or a reverse-proxy/WAF rate limit.
- Password resets are single-use, expire, and revoke every active session. The
  raw reset token is only placed in a client-side URL fragment, avoiding server
  access logs.
- Sensitive administrative actions are recorded in `audit_logs`; audit-log
  access requires the `audit:read` permission.
- Guest identity cookies are HttpOnly and SameSite-protected. Only SHA-256
  token hashes are stored; guest records collect no email address, raw IP
  address, or public account profile. Expired identities are removed by the
  maintenance cleanup, and comments retain their content without the guest
  reference.
- Like and comment endpoints are rate-limited and return no-store responses.
  New comments are published immediately, while authorized moderators can hide
  them without deleting their content. Comments are rendered as plain text
  rather than interpreted HTML.
- Guest conversation access tokens are 256-bit values stored as SHA-256 hashes.
  The raw token is returned only once and stored in browser `localStorage` so a
  reader can return to their conversation after a refresh; it is never included
  in URLs. Conversation data is visible only to the token holder and staff with
  `messages:manage`.
- Guest messaging endpoints return no-store responses and do not log message
  bodies or access tokens. The admin inbox uses server-side pagination and
  authorization, and Socket.IO room membership is checked on the server rather
  than trusted from client payloads.
- Test database resets are refused unless the database name contains `test`.

## Next phase

Phase 11 introduces persistent real-time notifications for authorized staff.
Do not add future-phase business features without explicit approval.
