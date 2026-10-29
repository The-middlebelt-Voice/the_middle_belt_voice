# Admin Dashboard & Website Analytics — Phase Roadmap

## Project Context

**Project:** The Middle Belt Voice  
**Feature:** Advanced Admin Dashboard and Website Analytics

### Existing Technology Stack
- Frontend: Next.js + TypeScript
- Backend: Express + TypeScript
- Database: PostgreSQL
- ORM: Sequelize

### General Implementation Rules

Before implementing any phase, the coding agent must:

1. Read `agent.md`, `phases.md`, all applicable `SKILL.md` files, and relevant project documentation.
2. Inspect the existing implementation before changing code.
3. Identify reusable models, API endpoints, components, analytics systems, and utilities.
4. Implement only the currently requested phase.
5. Preserve existing features, database records, environment variables, authentication, design, and API contracts.
6. Create a dedicated Git branch for the phase if the repository's established workflow requires it.
7. Run the relevant tests, lint checks, TypeScript checks, and builds.
8. Fix failures caused by the implementation before declaring the phase complete.
9. Update this phase tracker with actual results.
10. Stop after completing the requested phase. Do not begin the next phase without explicit authorization.

Never use fabricated analytics data in production. Do not reset the database, delete existing migrations, overwrite secrets, or commit and push unless authorized.

---

# Phase 1 — Codebase Audit and Analytics Architecture

**Status:** Completed  
**Completed:** 2026-10-28 (re-audited against the current repository)  
**Branch:** main  
**Notes:** Documentation-only audit. No application code, migration, environment file, or secret was modified. The pre-existing uncommitted `.gitignore` change was preserved. The roadmap file in this repository is named `adnvancePhases.md` (not `advancedPhases.md`).

## Objective
Understand the existing application and create a safe, detailed implementation plan without prematurely building the complete dashboard.

## Audit Scope
- Read the project agent instructions, this roadmap, `PHASES.md`, `README.md`, and the `admin-dashboard`, `project-architecture`, `database`, `authentication-authorization`, `email-subscriptions`, `notifications`, `reader-interactions`, and `design-system` skill files.
- Inspected the Next.js 16 App Router frontend, the Express + TypeScript backend, Sequelize models/migrations, authentication, permissions, analytics routes, admin pages, public content pages, and tests.
- Verified the currently registered analytics routes, data models, indexes, trackers, UI, and environment-variable usage.
- This phase changes no code. No test suite, migration, or build was run because there is nothing new to compile or migrate. Existing test commands are identified below for later phases.

## Verified Current State

### 1. Architecture and authentication
- Single repository: Next.js frontend in `app/`, Express API in `backend/`, PostgreSQL + Sequelize models and forward-only migrations.
- Admin API is mounted at `/api/admin` through `createLazyAdminRouter`. The analytics router is mounted at `/api/admin/analytics`.
- Admin analytics endpoints require a valid session and the `content:manage` permission via `requireAuth`/`requirePermission`. They return `Cache-Control: no-store`.
- Public analytics is mounted separately at `/api/analytics` and does not require authentication.
- The permission registry contains: `audit:read`, `staff:manage`, `content:manage`, `magazines:manage`, `comments:moderate`, `messages:manage`, `subscriptions:read`, `media:manage`, `settings:manage`. There is no `content:read` permission.

### 2. Persisted analytics data
- `content_views` (`ContentView` model, migration `20261029000000-create-content-views.ts`):
  - `content_type` (`article` | `magazine`), `article_id`, `magazine_id`, `visitor_key`, `ip_hash`, `user_agent`, `referrer`, `viewed_at`, timestamps.
  - Foreign keys to `articles` and `magazine_editions` with `ON DELETE CASCADE`.
  - Indexes: `(article_id, viewed_at)`, `(magazine_id, viewed_at)`, `(content_type, viewed_at)`, `(visitor_key, viewed_at)`.
  - No unique constraint, no check constraint linking `content_type` to the populated reference, and no index on `viewed_at` alone.
- `content_shares` (`ContentShare` model, migration `20261029100000-create-content-shares.ts`):
  - `content_type`, `article_id`, `magazine_id`, `platform`, `visitor_key`, `ip_hash`, `user_agent`, `referrer`, `shared_at`, timestamps.
  - Indexes: `(article_id, shared_at)`, `(magazine_id, shared_at)`, `(content_type, shared_at)`.
  - No dedupe constraint and no `visitor_key`/`shared_at` index.

### 3. Public tracking behavior
- `POST /api/analytics/track`:
  - Accepts `contentType`, `articleId`/`magazineId`, and `referrer`.
  - Rejects unknown content types and missing IDs; returns 404 when the content record does not exist.
  - Accepts a view only when the record's `status === "published"`. It does not check `publishedAt <= now` or `archivedAt`, unlike the public content queries.
  - Builds `visitorKey = sha256(ip|user-agent)`, `ipHash = sha256(ip)`, truncates user agent to 512 and referrer to 1024 characters.
  - Suppresses a repeat for the same `(contentType, contentId, visitorKey)` within a fixed 10-second window using a read-then-insert check.
  - Returns 201 when recorded, 200 when suppressed as recent, and 202 when the content is not published.
- `POST /api/analytics/share`:
  - Records a `content_shares` row for published content with `platform` truncated to 50 characters.
  - Has no duplicate suppression, no rate limiting, and no platform allowlist.
- Both public endpoints have no rate limiter, no CSRF requirement (correct for public telemetry), and no bot filtering.
- The read-then-insert dedupe is race-prone: concurrent requests can both pass the existence check and insert. There is no transaction, lock, or unique constraint to make it idempotent.
- `app/(public)/news/[slug]/_view-tracker.tsx` and `app/(public)/magazines/[slug]/_view-tracker.tsx` guard against repeat calls with a React `useRef`. They use `navigator.sendBeacon` with an `application/json` blob, falling back to `fetch` with `keepalive`. A component remount or a repeat visit after 10 seconds counts as another view.
- `app/(public)/news/[slug]/_share-button.tsx` calls the share endpoint after Web Share or clipboard copy. Magazines have no share button, although the share API supports magazines.
- Trackers use `NEXT_PUBLIC_API_BASE`; the rest of the public client uses `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_API_BASE_URL`, or the hard-coded `/api` rewrite. This inconsistency must be resolved before relying on tracking in all deployments.

### 4. Admin analytics APIs (existing contracts)
- `GET /api/admin/analytics/overview?days=1..365`:
  - Returns `periodDays`, `totalViews`, `articleViews`, `magazineViews`, `totalShares`, `articleShares`, `magazineShares`, and `viewsByDay` grouped with `date_trunc('day', viewed_at)`.
  - Uses hard-coded `parseInt`/clamping instead of validated schemas. Counts are not filtered by current content status.
- `GET /api/admin/analytics/top-content?days=1..365&limit=1..50`:
  - Returns top articles and magazines by view count, including title/slug/edition number.
  - Does not restrict results to currently published content.
- `GET /api/admin/analytics/content/:contentType/:id?days=1..365`:
  - Returns total views and daily views for one article or magazine.
  - Validates only that `contentType` is `article` or `magazine`; the UUID is not validated, so malformed IDs can reach PostgreSQL and produce a 500 instead of a 400.
- All three endpoints aggregate in PostgreSQL with `COUNT`/`GROUP BY`; they do not load every row into application memory.
- No endpoint yet returns engagement, comments, likes, shares by time, category performance, subscription growth, comparison periods, or editorial activity.

### 5. Admin UI (existing)
- `app/admin/analytics/page.tsx` is a client page that loads the overview and top-content endpoints and renders three summary cards, a custom div-based views chart, and top article/magazine lists. It has a period selector (7/30/90/365 days).
- The page has error handling and a basic "No data" state, but no skeleton loading, no share metrics, no pagination, no clickable content links, no comparison indicators, and no individual content analytics page.
- `app/admin/page.tsx` lists an Analytics card only when the session contains the `content:read` permission. That permission does not exist, so the card is never shown to any role. The admin header does not include an Analytics link either.
- `GET /api/admin/dashboard/overview` returns article counts by status, active categories, magazine total (not a published split), pending comments, open conversations, media total, active subscriptions, and unread notifications. It returns no traffic metrics.
- Existing reusable UI: `AdminHeader`, card patterns, `components/ui/skeleton.tsx`, `empty-state.tsx`, `notice.tsx`, and the design-system tokens. Charting is custom CSS/divs; no charting library is installed.

### 6. Engagement, subscriptions, and activity sources
- Comments: `comments.status` = `pending` | `approved` | `rejected` | `spam`; public interaction reads only `approved`; moderation is transactional and writes audit events `comment.<status>` and `comment.deleted`.
- Likes: `guest_likes` has a unique `(article_id, guest_id)` constraint and an index on `guest_id`.
- Shares: now tracked in `content_shares` (the earlier audit incorrectly listed shares as untracked), but without dedupe or rate limiting.
- Subscriptions: `email_subscriptions.status` = `pending` | `active` | `unsubscribed`; timestamps `consentAt`, `verifiedAt`, `unsubscribedAt`, `createdAt`; optional `source`; categories are many-to-many; `email_suppressions` records unsubscribed addresses. Admin subscription listing exists but the `/admin/subscriptions` page is still a placeholder.
- Audit logs: `audit_logs` records article/category/magazine lifecycle, comment moderation/deletion, conversation replies/status changes, authentication events, and staff creation. The read endpoint is limited to the latest 50 logs and requires `audit:read`.
- Notifications: persisted for `new_conversation`, `new_guest_message`, and `new_comment`; dedupe keyed by recipient; Socket.IO delivers live signals.
- Subscription lifecycle is not written to `audit_logs`; it can only be inferred from `createdAt`/`verifiedAt`/`unsubscribedAt`.

### 7. Testing and configuration
- There are backend tests for auth, content, interactions, messaging, notifications, subscriptions, email, media, rate limiting, and the database. None cover `/api/analytics/track`, `/api/analytics/share`, or the admin analytics endpoints.
- Available commands: `pnpm typecheck`, `pnpm lint`, `pnpm api:typecheck`, `pnpm api:lint`, `pnpm api:test`, `pnpm api:test:db`, `pnpm api:test:redis`, `pnpm build`, `pnpm api:build`, and the aggregate `pnpm check`.
- Database integration tests require a disposable `TEST_DATABASE_URL`; Redis-backed rate-limit tests require `REDIS_URL`.
- No additional external service is required for analytics. Redis is optional for shared rate limiting.

## Existing Metrics
| Metric | Source | Current calculation | Reliability | Limitations |
| --- | --- | --- | --- | --- |
| Published articles | `articles` | `COUNT(status='published')` in the admin dashboard | Medium | Does not require `publishedAt <= now`/`archivedAt IS NULL` as public queries do |
| Published magazines | `magazine_editions` | Only total magazines in the dashboard | Low | No published/draft split |
| Draft/review/scheduled | `articles.status` | Counts by status; draft+review are combined in the dashboard | High | Review is not separated in the overview |
| Article/magazine views | `content_views` + tracker | Count of accepted events in a period | Medium-High | Only post-migration events; 10-second dedupe; no bot filter; race-prone dedupe |
| Shares | `content_shares` + share button | Count of share events | Medium | No dedupe or rate limit; article UI only |
| Comments | `comments` | Counts by status; public count is approved only | High | Submission/moderation timestamps are both available but not used consistently |
| Likes | `guest_likes` | Count per article; unique guest/article | High | Anonymous only; no time-series endpoint |
| Newsletter subscribers | `email_subscriptions` | Active count on dashboard; list on admin API | High | No aggregate growth/analytics; admin page placeholder |
| Subscriber status changes | subscription timestamps | Inferred from `createdAt`, `verifiedAt`, `unsubscribedAt` | Medium | No explicit status-change event log |
| Publication activity | `articles.publishedAt`, `magazine_editions.publishedAt` | Available but not aggregated | High | No time-series endpoint |
| Categories | `categories`, `articles.categoryId` | Counts/relations only | High | No category performance aggregation |
| Recent admin activity | `audit_logs`, `notifications` | Query-based | High | No dashboard feed; audit endpoint limited to 50 rows |

## Missing Capabilities
- A shared analytics service for aggregation, comparisons, and consistent metric definitions.
- Time-series APIs for views, engagement, publication activity, and subscription growth.
- Ranking APIs by likes, comments, shares, engagement actions, and engagement rate.
- Category analytics and editorial insight endpoints.
- Comparison-period calculations with zero-baseline guards.
- Subscription summary/growth endpoints and a functional subscriber-management UI.
- A recent-activity/editorial-operations feed linked to management pages.
- Individual content analytics UI and links from dashboard rankings.
- Idempotent view counting under concurrency.
- Rate limiting for view/share tracking.
- Bot filtering policy and a defensible unique-visitor definition.
- Analytics tests (tracking, dedupe, authorization, date filtering, empty datasets).
- Alignment of environment variables used by trackers.
- Historical reconstruction before the `content_views` migration (impossible; must be documented as unavailable).

## Metric Definitions (Authoritative for Phases 2–10)
All periods are half-open intervals `[start, end)` and are evaluated server-side. Day grouping defaults to UTC (`date_trunc('day', timestamp)`) unless a later phase explicitly introduces a publication timezone; display labels may localize the date.

| ID | Metric | Definition | Primary source | Availability / notes |
| --- | --- | --- | --- | --- |
| M1 | Published articles | `articles.status='published' AND archived_at IS NULL AND published_at <= now()`; soft-deleted rows excluded | `articles` | Available; dashboard must be aligned with public queries |
| M2 | Published magazines | `magazine_editions.status='published' AND published_at <= now()`; soft-deleted rows excluded | `magazine_editions` | Available |
| M3 | Draft articles | `articles.status='draft'` | `articles` | Available |
| M4 | Articles in review | `articles.status='review'` | `articles` | Available; currently combined with drafts |
| M5 | Scheduled articles | `articles.status='scheduled'` | `articles` | Available |
| M6 | Page view event | One accepted `content_views` row with server-generated `viewed_at` | `content_views` | Available after migration; not a unique person |
| M7 | Total page views | Count of M6 rows with `viewed_at` in the period | `content_views` | Available |
| M8 | Content page views | M7 filtered by `content_type` and `article_id`/`magazine_id` | `content_views` | Available |
| M9 | Approximate unique visitors | `COUNT(DISTINCT visitor_key)` for M6 rows in the period | `content_views` | Optional; approximate only (IP+UA hash collisions, NAT, UA changes). Never label as true unique people |
| M10 | Likes | Count of `guest_likes` created in the period | `guest_likes` | Available; unique per guest/article |
| M11 | Approved comments | Count of comments with `status='approved'`, attributed by `created_at` | `comments` | Available; pending/rejected/spam are separate moderation counts |
| M12 | Shares | Count of `content_shares` rows with `shared_at` in the period | `content_shares` | Available but repeated actions currently inflate it |
| M13 | Engagement actions | M10 + M11 + M12 for the same period | `guest_likes`, `comments`, `content_shares` | Available; counts actions, not people |
| M14 | Engagement rate | `M13 / M7 * 100`; show `null`/unavailable when `M7 = 0` | Derived | Available; do not show a percentage from a zero denominator |
| M15 | Active subscribers | Count of `email_subscriptions` with `status='active'` | `email_subscriptions` | Available |
| M16 | New subscriptions | Count of subscriptions created in the period; suppressed/no-op submissions create no row | `email_subscriptions.createdAt` | Available |
| M17 | Unsubscribes / churn | Count of subscriptions with `unsubscribed_at` in the period | `email_subscriptions.unsubscribedAt` | Available; no full status-change history |
| M18 | Net subscriber growth | M16 − M17 for the period; growth rate only when the previous-period baseline is non-zero | Derived | Available with the stated limitation |
| M19 | Publication activity | Published articles (M1 with `published_at` in period) + published magazines (M2 with `published_at` in period) | `articles`, `magazine_editions` | Available |
| M20 | Category performance | Aggregate published articles by `category_id`; each article has one category, so no join multiplication | `articles`, `categories` | Available; magazines are not categorised |
| M21 | Top content | Per-content aggregates (M8, M10–M14) over the period, restricted to published content, ordered by the selected metric with deterministic tie-breakers (views, then title/id) | Derived | Rankings must change with the selected metric |
| M22 | Comparison period | Immediately preceding interval of equal duration: `[start - duration, start)` | Derived | Show absolute and percentage change; suppress percentages when the baseline is 0 |
| M23 | Administrative activity | Persisted `audit_logs`/`notifications` events ordered by real timestamps | `audit_logs`, `notifications` | Available; audit endpoint needs pagination/filters |

## Proposed Architecture
- **Backend:** Add a dedicated analytics service/repository (for example `backend/src/analytics/`) that centralises M1–M23 queries, date-range parsing, published-content eligibility, deterministic grouping, and comparison windows. Keep existing endpoints backward compatible while extending them.
- **Validation:** Use the existing Zod validation patterns for `days`, `start`/`end`, `limit`, content type, and UUID parameters. Never interpolate user input into SQL; continue using Sequelize bindings/literals safely.
- **Authorization:** Keep all private analytics behind `requireAuth` + an appropriate permission. There is no `content:read`; either use `content:manage` consistently or add a documented read permission in a later authorized phase. Never rely on UI hiding.
- **Data foundation:** Reuse `content_views` and `content_shares`; do not add parallel counters. Any hardening (idempotency, indexes, constraints) must use new forward-only migrations that preserve existing rows.
- **Frontend:** Reuse `AdminHeader`, design-system cards, skeletons, empty/error states, and the existing custom chart approach. No new chart library is needed. Make rankings/links navigate to the individual content analytics view.
- **Privacy:** Return aggregates only. Do not expose `visitor_key`, `ip_hash`, user agents, subscription emails, or raw guest data from analytics endpoints.
- **Historical data:** Views exist only from the `content_views` migration forward. The dashboard must show an honest "no historical data" state rather than inventing prior periods.

## Known Risks and Gaps to Address in Later Phases
1. Concurrent view requests can double-count because dedupe is read-then-insert without a constraint/lock.
2. Public track/share endpoints are unrated, so they can be abused to inflate metrics.
3. Publication eligibility at tracking time is weaker than the public content queries.
4. Share events have no dedupe and magazines have no share UI.
5. Top-content and overview queries do not exclude content that is no longer published.
6. The Analytics admin card is hidden by the non-existent `content:read` permission, and the header has no analytics link.
7. Individual content analytics exist at the API level but have no page or navigation.
8. There are no analytics tests; several endpoints bypass the project's Zod validation conventions.
9. Tracker environment variables are inconsistent across frontend clients.
10. True unique visitors and bot filtering are not implemented; do not claim them.
11. Subscription lifecycle has no audit/event log and the subscriber page is a placeholder.
12. Audit-log listing is capped at 50 rows with no pagination or date filtering.

## Dependencies
- Phase 2 depends on this phase's metric definitions and the decisions above; it must harden the existing tracking rather than create a second event system.
- Phase 3 depends on Phases 1–2 and owns the service/API contracts used by the UI.
- Phases 4–6 depend on Phase 3; Phase 7 depends on Phases 3–4; Phase 8 depends on Phases 3–4 plus the existing audit/notification data; Phase 9 depends on Phases 3, 5, and 6; Phase 10 verifies all of them.
- No new external service or library is required for analytics. PostgreSQL is mandatory; Redis remains optional for shared rate limiting; database integration tests require `TEST_DATABASE_URL`.

## Decisions Required Before Phase 2 Implementation
- Confirm the accepted view rule: count every eligible event, suppress exact repeats within the existing 10-second window, and count a legitimate repeat after that window.
- Confirm whether obvious bot user agents should be excluded and document the rule; do not add invasive fingerprinting.
- Confirm the day-grouping timezone (proposed: UTC) and display convention.
- Confirm whether share events should be deduplicated and how repeat shares are defined.
- Confirm whether a read-only analytics permission should be introduced or whether `content:manage` remains the sole gate.

## Acceptance Criteria
- [x] Existing functionality understood
- [x] Existing versus missing analytics functionality documented
- [x] Metric definitions and data sources documented
- [x] No unrelated implementation changes made
- [x] Architecture plan based on the actual repository
- [x] Dependencies between future phases documented
- [x] Security, privacy, data-integrity, and testing gaps identified


---

# Phase 2 — Analytics Data Foundation and View Tracking

**Status:** Completed
**Completed:** 2026-10-29
**Branch:** main
**Commit:** `2b7e0d1` (pushed to `origin/main`)
**Notes:** Phase 2 is implemented and verified. The authorized scope also delivered adjacent admin analytics and subscriber-management work that belongs to later phases; those phases remain incomplete and are not marked complete here.

## Implementation Summary
- Reused the existing `content_views` and `content_shares` event tables. No duplicate counter system was introduced.
- Hardened `POST /api/analytics/track`: Zod validation, published-content eligibility aligned with public queries, server-side advisory-lock deduplication, `201` recorded, `200` suppressed, and `202` for ineligible content.
- Hardened `POST /api/analytics/share`: same eligibility rules, 10-second per-content/visitor/platform deduplication, platform normalization with an allowlist, and unknown platforms stored as `other`.
- Added distributed-capable rate limits: views 60/minute and shares 20/minute per client identity.
- Added `guests.visitor_hash` plus a client visitor ID header so simultaneous first-load tabs resolve to one anonymous identity even before a cookie is issued.
- Updated article and magazine view trackers to use `fetch` with `PUBLIC_API_BASE`; added share tracking to magazine detail pages.
- Fixed the admin analytics router to apply `requireAuth` before `requirePermission`, which previously made all admin analytics requests return `401`.
- Forward-only migration `20261030120000-add-guest-visitor-and-analytics-indexes.ts` adds the guest visitor hash and analytics query indexes. Existing rows are preserved.

## View-Counting Rules (Implemented)
- An eligible view is one accepted `content_views` row created by the server. Article eligibility is `status='published'`, `archived_at IS NULL`, and `published_at <= now()`. Magazine eligibility is `status='published'` and `published_at <= now()`.
- The same `(content type, content, visitor_key)` is suppressed for 10 seconds using a PostgreSQL advisory transaction lock, so concurrent requests cannot double-insert.
- A legitimate repeat visit after the 10-second window is counted. Frontend remounts, rerenders, and Strict Mode initialization do not add extra requests.
- `visitor_key` remains `SHA-256(IP + user agent)`. Dashboard unique visitors are approximate and must not be described as unique people.
- Share events use the same 10-second rule per `(content, visitor, platform)`.
- Views exist only from the original `content_views` migration forward. Historical traffic before that migration is unavailable and must not be reconstructed.

## Files Changed
- `backend/src/routes/public-analytics.ts`: hardened tracking/share endpoints and deduplication.
- `backend/src/analytics/content-eligibility.ts`: shared publication eligibility rules.
- `backend/src/middleware/rate-limit.ts`: analytics rate limiters.
- `backend/src/interactions/guest-identity.ts`, `backend/src/models/guest.ts`: multi-tab anonymous visitor identity.
- `backend/src/database/migrations/20261030120000-add-guest-visitor-and-analytics-indexes.ts`: forward-only indexes/column.
- `backend/src/routes/admin-analytics.ts`: authentication fix, validation, eligibility filtering, comparisons, per-content analytics.
- `backend/src/routes/admin-subscriptions.ts`, `backend/src/subscriptions/service.ts`, `backend/src/routes/public-subscriptions.ts`, `backend/src/models/email-subscription.ts`: subscriber summary, filters, history, and lifecycle audit events.
- `lib/api-url.ts`, `lib/visitor-id.ts`, `lib/reader-api.ts`, `lib/api.ts`, `lib/messaging-socket.ts`, `lib/admin-api.ts`: consistent API base and client integration.
- `app/(public)/news/[slug]/_view-tracker.tsx`, `app/(public)/magazines/[slug]/_view-tracker.tsx`, `app/(public)/news/[slug]/_share-button.tsx`, `app/(public)/magazines/[slug]/page.tsx`: tracker/share integration.
- `app/admin/analytics/page.tsx`, `app/admin/analytics/[contentType]/[id]/page.tsx`, `app/admin/analytics/[contentType]/[id]/_content-analytics.tsx`, `app/admin/subscriptions/page.tsx`, `app/admin/page.tsx`, `app/admin/_components/admin-header.tsx`: adjacent admin UI/navigation work (later phases remain incomplete).
- `backend/tests/analytics.test.ts`, `backend/tests/admin-subscriptions.test.ts`, `backend/tests/interactions.test.ts`, `backend/package.json`: new coverage and inclusion in `test:db`.
- `.env.example`: documented `NEXT_PUBLIC_API_URL` and optional `API_PROXY_TARGET`.

## Database and API Changes
- Migration adds `guests.visitor_hash` (nullable, unique), `content_shares(visitor_key, shared_at)`, and `content_views(viewed_at)`.
- Public endpoints: `POST /api/analytics/track`, `POST /api/analytics/share` (behavior hardened; response semantics preserved/extended).
- Admin endpoints: analytics overview/top-content/details now authenticated, validated, and eligibility-filtered; subscription list/summary/history added or hardened.
- No existing API contract was removed.

## Validation
- `pnpm api:typecheck` — passed.
- `pnpm typecheck` — passed.
- `pnpm api:build` — passed.
- `pnpm build` — passed after clearing stale `.next` cache. An earlier Turbopack panic was resolved by removing generated build cache; no source change was required for that.
- `pnpm --dir backend exec vitest run tests/analytics.test.ts tests/interactions.test.ts` against disposable PostgreSQL — 13 passed.
- `pnpm --dir backend exec vitest run tests/admin-subscriptions.test.ts` — 4 passed.
- Full selected DB suite (database, auth, content, interactions, messages, notifications, subscriptions, email, analytics, admin subscriptions) — 107 passed, 3 pre-existing failures unrelated to this phase: two subscription validation tests expect `422` while the existing endpoint returns `400`, and one auth cleanup test expects an older result shape without subscription cleanup fields.
- Targeted ESLint on all changed source/test files — passed.
- Repo-wide `pnpm api:lint` still reports 27 pre-existing errors in unrelated files; none are in the files changed here.
- Repo-wide `pnpm lint` includes generated `.vercel/output` assets and pre-existing errors/warnings; targeted lint on changed frontend files passed.
- Redis-backed distributed rate-limit tests were not run because `REDIS_URL` is unavailable; in-memory limits were exercised.

## Known Limitations
- Unique visitors remain approximate (`IP + user agent`), and bot filtering is not implemented.
- No historical analytics exist before the original `content_views` migration.
- Redis-backed shared rate limiting is implemented through the existing store factory but was not integration-tested in this environment.
- Later roadmap phases (3–10) remain incomplete despite some adjacent API/UI work being present.

## Objective
Establish a reliable, persistent foundation for recording and retrieving website activity.

## Tasks

### 1. Reuse existing tracking
Inspect the current view-tracking implementation.

If reliable tracking already exists, reuse it and fix only the gaps necessary for the dashboard.

Do not introduce duplicate counters or event systems.

### 2. Implement missing view tracking
Where necessary, ensure views can be recorded for:
- Published articles.
- Published magazines.
- Other supported public content detail pages.

Each accepted view event should have the necessary content reference, content type where applicable, and server-generated timestamp.

### 3. Prevent incorrect counts
- Prevent accidental duplicate events caused by React Strict Mode, hydration, rerenders, and repeated initialization.
- Define how legitimate repeat visits are counted.
- Handle concurrent requests correctly.
- Use idempotency where appropriate.
- Apply sensible rate limiting.
- Avoid invasive visitor fingerprinting.
- Do not require visitor registration.

### 4. Protect content availability
- Only count eligible published content.
- Do not count admin analytics-page visits as public views.
- Ensure analytics failures do not prevent article pages from loading.
- Do not expose raw tracking identifiers publicly.

### 5. Database changes
If needed:
- Add safe Sequelize migrations.
- Add appropriate indexes.
- Preserve existing records.
- Avoid destructive synchronization.
- Document how new tracking affects historical reporting.

### Deliverables
- Reliable view-tracking functionality.
- Any necessary database migrations and indexes.
- Documented view-counting rules.
- Automated tests for tracking and duplicate prevention.

### Acceptance Criteria
- [x] Opening eligible content records a view according to the documented rules.
- [x] Views persist across page refreshes and server restarts.
- [x] Concurrent events do not cause lost increments.
- [x] Duplicate frontend initialization does not incorrectly inflate counts.
- [x] Existing public content pages continue working.

**Dependency:** Phase 1.

---

# Phase 3 — Backend Analytics Services and APIs

**Status:** Completed
**Completed:** 2026-10-29
**Branch:** main
**Commit:** `2b7e0d1` (pushed to `origin/main`)
**Notes:** Phase 3 backend services and APIs are implemented and verified. No later phase UI work was started.

## Implementation Summary
- Added reusable analytics services under `backend/src/analytics/`: period resolution, dashboard summary, UTC time series, rankings, category performance, and shared exports.
- Period filters support either `days=1..365` or an end-exclusive `start`/`end` range up to 731 days. Granularity is validated as `day`, `week`, or `month`; automatic granularity is day for up to 31 days, week for up to 180 days, and month beyond that.
- Extended `GET /api/admin/analytics/overview` additively with content counts, all-time and period traffic, engagement, comments, subscriptions, previous-period comparisons, and richer overview data. Existing fields remain present.
- Added `GET /api/admin/analytics/timeseries` for views, engagement actions, publication activity, and subscription growth.
- Extended `GET /api/admin/analytics/top-content` with `metric`, `contentType`, `page`, and `limit`. It preserves `topArticles`/`topMagazines` while returning complete ranking entries and pagination metadata.
- Added `GET /api/admin/analytics/categories` with category-level content, traffic, and engagement metrics, sorting, and pagination.
- Kept all analytics routes behind `requireAuth` plus the `content:manage` permission and set `Cache-Control: no-store`.
- Rankings use parameterized PostgreSQL queries, eligibility joins, and database aggregation. Metrics for each returned item are loaded with grouped queries so joins do not multiply counts.
- Updated frontend analytics client types and additive API methods in `lib/admin-api.ts`; no Phase 4 dashboard UI was implemented.
- Documented the analytics API contracts and metric semantics in `README.md`.

## Files Changed
- `backend/src/analytics/period.ts`, `summary.ts`, `timeseries.ts`, `rankings.ts`, `categories.ts`, `index.ts`: new reusable analytics services and shared contracts.
- `backend/src/routes/admin-analytics.ts`: validated overview, time-series, ranking, category, and per-content endpoints; preserved existing response fields.
- `backend/src/database/migrations/20261031090000-add-analytics-aggregation-indexes.ts`: forward-only aggregation indexes.
- `backend/tests/analytics.test.ts`: expanded to 10 tests covering summary extensions, time series, validation, ranking eligibility, category metrics, empty datasets, authorization, and existing analytics behavior.
- `lib/admin-api.ts`: additive analytics response types and client methods.
- `README.md`: analytics API documentation.

## Database and API Changes
- Migration adds `guest_likes(created_at)`, `comments(status, created_at)`, and `email_subscriptions(unsubscribed_at)` indexes. Existing tables and records are preserved.
- Added `GET /api/admin/analytics/timeseries` and `GET /api/admin/analytics/categories`.
- Extended `GET /api/admin/analytics/overview` and `GET /api/admin/analytics/top-content` additively.
- Retained `GET /api/admin/analytics/content/:contentType/:id` and its existing fields.
- No existing endpoint or response field was removed.

## Validation
- `pnpm api:typecheck` — passed.
- `pnpm typecheck` — passed.
- `pnpm --dir backend exec eslint src/analytics src/routes/admin-analytics.ts tests/analytics.test.ts src/database/migrations/20261031090000-add-analytics-aggregation-indexes.ts` — passed.
- `pnpm exec eslint lib/admin-api.ts` — passed.
- `pnpm --dir backend exec vitest run tests/analytics.test.ts` with disposable PostgreSQL — 10 passed.
- Full selected DB suite with disposable PostgreSQL (`backend test:db`) — 112 passed, 3 pre-existing failures unrelated to Phase 3: two subscription validation tests expect `422` while the existing endpoint returns `400`, and one auth cleanup test expects an older result shape without subscription cleanup fields.
- `pnpm api:build` — passed.
- `pnpm build` — passed.
- The migration applied and rolled back successfully as part of the database test suites.
- Repo-wide lint retains the previously documented unrelated baseline failures; targeted lint passed for every file changed in this phase.
- Redis-backed tests were not run because `REDIS_URL` is unavailable.

## Known Limitations
- Rankings and category engagement use currently eligible published content. Historical traffic for content that has since been unpublished or archived is excluded from those rankings.
- Magazines have no likes or comments, so magazine engagement is based on shares only.
- Unique visitors remain approximate and are not described as unique people.
- Historical analytics before the original tracking migration remain unavailable.
- Phase 4 and later dashboard UI phases remain incomplete; Phase 3 only supplies their contracts.

## Objective
Create secure, reusable backend services for retrieving accurate analytics from PostgreSQL.

## Tasks

### 1. Dashboard summary API
Provide metrics for:
- Total content.
- Published articles.
- Published magazines.
- Drafts.
- Scheduled content, if supported.
- Total views.
- Views within a selected period.
- Comments.
- Likes or reactions, if implemented.
- Eligible engagement actions.
- Newsletter subscriber counts, where available.

### 2. Time-series analytics API
Provide grouped data for:
- Views over time.
- Engagement over time.
- Content publication activity.
- Subscription growth.

Support valid date ranges and appropriate daily, weekly, or monthly grouping.

### 3. Ranking APIs
Support:
- Top content by engagement.
- Top content by views.
- Top content by comments.
- Top content by likes or reactions, if available.
- Top content by engagement rate, when meaningful.

### 4. Category analytics API
Return category-level content and engagement metrics using the existing category model.

### 5. Security and validation
- Require server-side administrator authorization.
- Validate query parameters.
- Prevent SQL injection.
- Apply pagination where needed.
- Return consistent error responses.
- Avoid exposing private subscriber or visitor information.

### 6. Performance
- Use database aggregation rather than loading every record into application memory.
- Avoid joins that multiply counts.
- Use appropriate indexes.
- Avoid unnecessary duplicate queries.

### Deliverables
- Reusable analytics services.
- Protected analytics API endpoints.
- Input validation.
- Automated backend tests.
- Updated API documentation.

### Acceptance Criteria
- [x] Analytics APIs return accurate database-backed results.
- [x] Date filtering works correctly.
- [x] Unauthenticated visitors cannot access private dashboard data.
- [x] Empty datasets return valid responses.
- [x] Existing API contracts remain compatible.

**Dependency:** Phases 1 and 2.

---

# Phase 4 — Core Dashboard UI and Website Overview

**Status:** Completed
**Completed:** 2026-10-29
**Branch:** main
**Commit:** `2b7e0d1` (pushed to `origin/main`)
**Notes:** Implemented the analytics-backed `/admin` landing dashboard. No Phase 5 charting or ranking work was started.

## Implementation Summary
- Rebuilt the admin landing page with an editorial dashboard heading, administrator welcome, role label, responsive content layout, last-updated timestamp, and a global 7/30/90/365-day range selector.
- Connected summary cards to `GET /api/admin/analytics/overview` for published content, published articles, published magazines, drafts, scheduled articles, total period views, all-time views, engagement actions, engagement rate, active subscribers, and new subscribers.
- Added previous-period comparisons with absolute change and percentage change where a valid baseline exists. Zero or unavailable baselines are labelled instead of showing misleading percentages; engagement-rate changes use percentage points.
- Added stale-request protection so rapid date-range changes cannot replace newer results with an older response.
- Added loading skeletons, a retryable error state, a no-activity empty state, and a restricted-analytics notice for administrators without `content:manage`.
- Preserved the existing admin header, session handling, sign-out flow, socket connection, permission-filtered management links, public-site link, and authentication redirect behavior.
- Corrected the client contract for analytics endpoints, which return raw JSON rather than the standard `{ data }` envelope. All analytics client methods now consume the raw response while other admin methods keep envelope unwrapping.
- Added a reusable metric-card and comparison component for the dashboard.

## Files Changed
- `app/admin/page.tsx`: analytics-backed dashboard layout, filter lifecycle, data states, summary cards, and preserved management navigation.
- `app/admin/_components/dashboard-metric-card.tsx`: reusable metric card, number formatting, and comparison indicator with zero-baseline handling.
- `lib/admin-api.ts`: raw-response handling for all analytics client methods.
- `README.md`: documented the dashboard in the administrative feature list and corrected the remaining-phases note.
- `adnvancePhases.md`: recorded Phase 4 completion and verification.

## Database and API Changes
- No database model, migration, index, or data change was required.
- No backend endpoint was added or modified. Phase 4 reuses the Phase 3 overview API and its existing `content:manage` authorization.
- The frontend analytics client was corrected to match the existing raw analytics response contracts.

## Validation
- `pnpm typecheck` — passed.
- `pnpm exec eslint app/admin/page.tsx app/admin/_components/dashboard-metric-card.tsx lib/admin-api.ts` — passed.
- `pnpm build` — passed, including TypeScript and all 42 generated routes.
- Analytics overview response fields and raw response shape were verified against `backend/src/routes/admin-analytics.ts` and `backend/src/analytics/summary.ts`.
- An authenticated browser-level walkthrough was not performed in this environment; the implementation was verified through the typed contract, targeted lint, type checking, and production build.
- Phase 3 analytics API tests remain 10/10 passing. They were not rerun for Phase 4 because no backend code changed.
- Repo-wide lint retains the previously documented unrelated baseline failures. Redis-backed tests remain unavailable without `REDIS_URL`.

## Acceptance Criteria
- [x] The dashboard loads actual backend data through the existing analytics API.
- [x] Cards update when the date-range filter changes, with stale responses ignored.
- [x] No production card displays fabricated statistics.
- [x] The layout is responsive across mobile, tablet, and desktop breakpoints.
- [x] Existing admin navigation, session authentication, authorization filtering, and sign-out continue to work.
- [x] Loading, error, retry, empty, and restricted-access states are implemented.
- [x] Comparisons show current and previous values, absolute change, and percentage change only where valid.

## Known Limitations
- The dashboard exposes preset ranges only (7, 30, 90, and 365 days). The backend already supports custom start/end queries for later dashboard work.
- Historical analytics before view tracking was introduced remain unavailable and are not inferred.
- Charting, top-content rankings, category performance, activity feeds, and individual content drill-downs remain in Phases 5–9.
- A live authenticated visual check with production-like content was not possible without credentials and browser automation.

## Objective
Build the main dashboard layout and connect its summary cards to the backend.

## Tasks

### 1. Dashboard layout
Create or improve the existing admin dashboard using the established design system.

Include:
- Dashboard heading.
- Appropriate welcome message.
- Last-updated timestamp.
- Global date-range selector.
- Responsive content layout.

### 2. Summary cards
Implement cards for:
- Total published content.
- Published articles.
- Published magazines.
- Total views.
- Engagement actions.
- Engagement rate, if supported.
- Active newsletter subscribers.
- New subscribers within the selected period.

Include additional draft or scheduled-content cards if those capabilities exist.

### 3. Comparison indicators
Where valid, show:
- Current-period value.
- Previous equivalent-period value.
- Absolute change.
- Percentage change.

Do not show misleading percentages when the comparison baseline is zero or unavailable.

### 4. UI states
Implement:
- Loading skeletons.
- Error states.
- Empty states.
- Responsive mobile layouts.
- Accessible controls.

### Deliverables
- Functional dashboard landing page.
- API-connected summary cards.
- Working global date-range selector.
- Error and empty-state handling.

### Acceptance Criteria
- The dashboard loads actual backend data.
- Cards update when applicable filters change.
- No production card displays fabricated statistics.
- Layout works on desktop, tablet, and mobile.
- Existing admin navigation and authentication continue working.

**Dependency:** Phase 3.

---

# Phase 5 — Engagement Trends and Top 20 Content

**Status:** Completed
**Completed:** 2026-10-29
**Branch:** `feat/dashboard-analytics`
**Commit:** `417eaee` (not pushed)
**Notes:** Completed Phase 5 on the existing Phase 3 time-series and ranking APIs and the Phase 4 analytics workspace. Phase 6 was already implemented; Phase 5 reused its individual-content analytics links and did not change Phase 6 behavior.

## Implementation Summary
- Replaced the single daily views chart with backend-driven views-over-time and engagement-over-time charts. The charts honor the selected period and the backend's UTC day/week/month granularity.
- Distinguished page views from eligible engagement actions. Engagement is shown as stacked likes, approved comments, and shares with a text legend and per-bucket accessible labels.
- Added a combined Top 20 published-content ranking for articles and magazines.
- Added ranking controls for total engagement actions, views, approved comments, likes, and engagement rate. Changing the metric requests a new ranking from the backend rather than relabeling an existing chart.
- Added rank, title, content type, primary category, publication date, views, likes, comments, shares, total eligible engagement actions, and engagement rate to the ranking table.
- Added stale-response protection for ranking requests and linked every ranked item to its existing individual content analytics page.
- Added loading, empty, retry, and error states for the charts and ranking table.
- Extended ranking entries with publication date and, for articles, the primary category. No existing analytics fields were removed.

## Files Changed
- `app/admin/analytics/page.tsx`: time-series loading, Top 20 state and metric changes, stale-response protection, and section composition.
- `app/admin/analytics/_components/trend-charts.tsx`: views and engagement trend charts with accessible labels, legends, and empty states.
- `app/admin/analytics/_components/top-content-ranking.tsx`: combined Top 20 table, metric selector, loading/error/empty states, and content analytics links.
- `app/admin/analytics/_components/format.ts`: null-safe analytics date formatting for magazine publication dates.
- `lib/admin-api.ts`: ranking publication-date and category fields.
- `backend/src/analytics/rankings.ts`: primary-category include and publication-date/category response fields.
- `backend/tests/analytics.test.ts`: ranking field coverage.
- `README.md`: documented the trend charts, Top 20 ranking, and enriched ranking entries.
- `adnvancePhases.md`: recorded Phase 5 completion and verification.

## Database and API Changes
- No database model, migration, or index change was required.
- Reused `GET /api/admin/analytics/timeseries` and `GET /api/admin/analytics/top-content`.
- Extended `top-content` ranking entries with `publishedAt` and `category`; all existing fields remain.
- The endpoint remains protected by `requireAuth` and `content:manage`.

## Validation
- `pnpm typecheck` — passed.
- `pnpm api:typecheck` — passed.
- `pnpm exec eslint app/admin/analytics/page.tsx app/admin/analytics/_components/format.ts app/admin/analytics/_components/trend-charts.tsx app/admin/analytics/_components/top-content-ranking.tsx lib/admin-api.ts` — passed.
- `pnpm --dir backend exec eslint src/analytics/rankings.ts tests/analytics.test.ts` — passed.
- `pnpm --dir backend exec vitest run tests/analytics.test.ts` with disposable PostgreSQL — 11 passed.
- Full selected DB suite with disposable PostgreSQL — 116 passed on an isolated rerun. An earlier run executed concurrently with the production build timed out in four content tests due resource contention; no content test failed on the isolated rerun.
- `pnpm build` — passed.
- `pnpm api:build` — passed.
- An authenticated browser-level visual walkthrough was not performed in this environment. Contracts were verified through API integration tests, TypeScript checks, linting, and production builds.

## Acceptance Criteria
- [x] Views and engagement charts use actual backend time-series data.
- [x] Top 20 content is ordered by the selected backend ranking metric across articles and magazines.
- [x] Date-range changes update both charts and the Top 20 ranking.
- [x] Empty, loading, retry, and error states are implemented.
- [x] Clicking a ranked content item opens its individual analytics page.
- [x] Page views remain distinct from likes, approved comments, shares, and total engagement actions.
- [x] Existing admin navigation, authentication, and analytics sections continue to work.

## Known Limitations
- The Top 20 includes only published content that has at least one recorded event for the selected metric, consistent with the existing ranking API.
- Magazines have no likes or comments, so magazine engagement is based on shares.
- The ranking table uses horizontal scrolling on narrow screens to preserve long titles and all metric columns.
- Historical views remain unavailable before view tracking was introduced and are not inferred.
- Underperforming-content detection remains intentionally unimplemented pending a defensible age-normalized baseline.

## Objective
Help the administrator understand how the website is performing and identify the most engaging articles and magazines.

## Tasks

### 1. Views-over-time chart
Create a chart displaying view trends for the selected date range.

### 2. Engagement-over-time chart
Show eligible engagement actions over time.

Use clear labels and distinguish engagement actions from page views.

### 3. Top 20 most engaging posts
Build a section ranking the 20 highest-performing published content items.

Include:
- Rank.
- Title.
- Content type.
- Category.
- Publication date.
- Views.
- Comments.
- Likes or reactions, if available.
- Shares, if tracked.
- Total eligible engagement actions.
- Engagement rate, when meaningful.

### 4. Ranking controls
Allow the administrator to switch between supported metrics:
- Total engagement actions.
- Views.
- Comments.
- Likes or reactions.
- Engagement rate.

The selected ranking metric must change the actual ranking, not merely the chart label.

### 5. Chart and table
- Use a horizontal bar chart for rankings where suitable.
- Provide a readable table or alternative view for long titles.
- Keep chart and table rankings consistent.
- Add links to individual content analytics pages.

### 6. Date filtering
Apply the selected date range consistently to the charts and rankings.

### Deliverables
- Views trend chart.
- Engagement trend chart.
- Top 20 ranking.
- Ranking metric selector.
- Chart/table navigation to content analytics.

### Acceptance Criteria
- Charts use actual backend data.
- Top 20 posts are correctly ranked.
- Date-range changes update results.
- Empty states are handled.
- Clicking a content item opens the correct analytics page.

**Dependency:** Phases 3 and 4.

---

# Phase 6 — Category Performance and Editorial Insights

**Status:** Completed
**Completed:** 2026-10-29
**Branch:** main
**Commit:** `2b7e0d1` (pushed to `origin/main`)
**Notes:** Implemented Phase 6 on the existing Phase 3 analytics APIs and Phase 4 dashboard foundation. Phase 5 was completed afterward on the same analytics foundation; Phase 5 did not require or change Phase 6 behavior.

## Implementation Summary
- Added a category performance section to `/admin/analytics` with a metric selector, horizontal bar visualization, and a complete category ranking table.
- Category rankings support views, eligible engagement actions, approved comments, likes, and shares. The table also shows published posts, engagement rate, and average engagement per published post.
- Added an additive `GET /api/admin/analytics/recent-content` endpoint that returns eligible articles and magazines published within the selected period, newest first, with period views, likes, comments, shares, engagement actions, and engagement rate.
- Added an editorial insights section with most-commented published content and recently published content performance.
- Existing most-viewed article and magazine lists were retained and renamed as most-viewed content for the selected period.
- Category links open the corresponding public category page. Content links open the existing individual content analytics page.
- Documented that category totals use each article's primary category, so multi-category content is counted once.
- Did not add underperforming-content claims because no defensible age-normalized comparison baseline exists. The dashboard states this explicitly rather than labelling new content as underperforming.

## Files Changed
- `app/admin/analytics/page.tsx`: category and insight data loading, stale-response protection, and new sections.
- `app/admin/analytics/_components/category-performance.tsx`: category metric selector, chart, ranking table, loading/error/empty states.
- `app/admin/analytics/_components/editorial-insights.tsx`: most-commented and recently published content sections plus the underperforming-content policy note.
- `app/admin/analytics/_components/format.ts`: shared analytics number, rate, and date formatting.
- `lib/admin-api.ts`: recent-content types/client method and expanded category sort types.
- `backend/src/analytics/recent-content.ts`: recent content query and metrics service.
- `backend/src/analytics/categories.ts`: added comment, like, and share category sorts.
- `backend/src/analytics/rankings.ts`: exported the existing period metric loader for reuse.
- `backend/src/analytics/index.ts`: exported recent-content service.
- `backend/src/routes/admin-analytics.ts`: added the protected recent-content route and query validation.
- `backend/tests/analytics.test.ts`: category sort and recent-content coverage.
- `README.md`: documented new endpoint, category sorting, category attribution, and recent-content metrics.
- `adnvancePhases.md`: recorded Phase 6 completion and verification.

## Database and API Changes
- No database model or migration change was required.
- Added `GET /api/admin/analytics/recent-content?days=...&limit=1..20`, protected by `requireAuth` and `content:manage`.
- Extended category sorting with `comments`, `likes`, and `shares`, while retaining existing sort values.
- No existing endpoint or response field was removed.

## Validation
- `pnpm typecheck` — passed.
- `pnpm api:typecheck` — passed.
- `pnpm exec eslint app/admin/analytics/page.tsx app/admin/analytics/_components/category-performance.tsx app/admin/analytics/_components/editorial-insights.tsx app/admin/analytics/_components/format.ts lib/admin-api.ts` — passed.
- `pnpm --dir backend exec eslint src/analytics src/routes/admin-analytics.ts tests/analytics.test.ts` — passed.
- `pnpm --dir backend exec vitest run tests/analytics.test.ts` with disposable PostgreSQL — 11 passed.
- Full selected DB suite with disposable PostgreSQL — 113 passed at Phase 6 completion. The three pre-existing auth-cleanup and subscription-validation failures were fixed afterward in `d64ea58`; the same suite then passed 116/116.
- `pnpm build` — passed.
- `pnpm api:build` — passed.
- An authenticated browser-level visual walkthrough was not performed in this environment. Data contracts were verified through API integration tests, type checking, linting, and production builds.
- Redis-backed tests were not required for Phase 6 and were not run.

## Acceptance Criteria
- [x] Category results use actual assigned categories and the documented primary-category attribution.
- [x] Rankings use the documented API calculation rules and support metric switching.
- [x] The selected date range is applied to category rankings, most-commented content, and recent content.
- [x] Category selection opens the corresponding public category page; content items open individual analytics.
- [x] No unsupported underperforming-content claims are shown.
- [x] Empty, loading, and error states are implemented for the new sections.
- [x] Existing admin navigation, authentication, and analytics sections continue to work.

## Known Limitations
- Category tables load the first 50 ranked categories because the existing analytics API caps the page limit at 50. The UI reports when more categories exist.
- Most-commented content covers approved comments only, consistent with public comment visibility.
- Magazines have no likes or comments, so their engagement is based on shares.
- Underperforming-content detection remains intentionally unimplemented until a defensible age-normalized baseline is defined.

## Objective
Help the administrator understand which subjects and categories attract readers and engagement.

## Tasks

### 1. Category ranking
Build a category performance section showing:
- Category name.
- Number of published posts.
- Views.
- Comments.
- Likes or reactions, if available.
- Eligible engagement actions.
- Engagement rate, when meaningful.
- Average engagement per published post, where appropriate.

### 2. Category visualization
Create a chart ranking categories by engagement.

Allow the administrator to switch between supported ranking metrics.

### 3. Category details
Where appropriate, allow a category to be selected to view its performance and related published content.

### 4. Editorial insights
Implement data-backed sections for:
- Most-viewed content.
- Most-commented content.
- Recently published content.
- Underperforming content, only when a defensible comparison method and sufficient data exist.

Do not treat newly published content as underperforming simply because it has had less time to attract readers.

### 5. Data correctness
- Respect actual category assignments.
- Avoid duplicate counts caused by database joins.
- Document how multi-category content is attributed.
- Exclude unpublished content from public performance rankings unless a metric explicitly concerns editorial workflow.

### Deliverables
- Category engagement chart.
- Category ranking table.
- Most-viewed content list.
- Most-commented content list.
- Recent content performance section.
- Optional underperforming-content insights where supported.

### Acceptance Criteria
- Category results use actual assigned categories.
- Rankings follow documented calculation rules.
- The date-range filter works.
- Category selection opens the appropriate destination.
- No unsupported or invented performance claims appear.

**Dependency:** Phases 3, 4, and 5.

---

# Phase 7 — Newsletter Subscription Analytics

**Status:** Completed
**Completed:** 2026-10-29
**Branch:** `feat/dashboard-analytics`
**Commit:** `70caa83` (not pushed)
**Notes:** Phase 7 reuses the existing subscription records and lifecycle audit events. No duplicate subscription system, management flow, or email-sending behavior was added.

## Implementation Summary
- Added a newsletter subscription section to `/admin/analytics` for administrators with `subscriptions:read`.
- Added summary cards for total records, active/confirmed subscribers, new records in the selected period, unconfirmed records, all-time unsubscribed records, and net period growth.
- Added active-subscriber growth rate using the active count at the start of the selected period as the baseline. The rate is reported as unavailable when that baseline is zero.
- Added a subscriber-growth chart that separately shows new records, unsubscribed records, net records, and active subscribers over the selected UTC day/week/month buckets.
- Added recent subscription lifecycle activity from the existing audit log, with subscriber email addresses masked in the response and UI.
- Linked the section to the existing subscriber-management page without duplicating management actions or sending emails.
- Hidden the entire subscription section from administrators without `subscriptions:read`; the activity endpoint independently enforces that permission server-side.
- Centralized the active-subscriber-at-date calculation so overview and time-series metrics use the same lifecycle rule.

## Files Changed
- `app/admin/analytics/page.tsx`: subscription activity loading, stale-response protection, permission-aware section rendering, and composition.
- `app/admin/analytics/_components/subscription-analytics.tsx`: summary cards, growth chart, recent activity, retry/loading/empty states, and management link.
- `app/admin/analytics/_components/format.ts`: shared UTC bucket label and label-thinning helpers.
- `app/admin/analytics/_components/trend-charts.tsx`: reused the shared bucket-label helpers without changing chart behavior.
- `lib/admin-api.ts`: subscription growth fields, time-series active/verified fields, activity type, and activity client method.
- `backend/src/analytics/subscriptions.ts`: shared active-subscriber-at-date query.
- `backend/src/analytics/summary.ts`: active-at-period-start, active change, and active growth rate.
- `backend/src/analytics/timeseries.ts`: verified records and active subscriber count per bucket.
- `backend/src/routes/admin-subscriptions.ts`: protected recent-activity endpoint with masked emails.
- `backend/src/subscriptions/service.ts`: exported the existing email-masking helper for reuse.
- `backend/tests/analytics.test.ts`: active baseline, status/date, and time-series growth coverage.
- `backend/tests/admin-subscriptions.test.ts`: activity authorization, email masking, limit validation, and editor-permission coverage.
- `README.md`: documented subscription analytics metrics and the activity endpoint.
- `adnvancePhases.md`: recorded Phase 7 completion and verification.

## Database and API Changes
- No database model, migration, index, or stored-data change was required.
- Extended `GET /api/admin/analytics/overview` subscription data with `activeAtStart`, `activeChange`, and `activeGrowthRate`.
- Extended `GET /api/admin/analytics/timeseries` subscription points with `verifiedSubscriptions` and `active`; existing fields remain.
- Added `GET /api/admin/subscriptions/activity?limit=1..20`, protected by `requireAuth` and `subscriptions:read`, returning recent lifecycle audit events with masked emails.
- No existing endpoint, response field, or permission was removed or weakened.

## Validation
- `pnpm typecheck` — passed.
- `pnpm api:typecheck` — passed.
- Targeted ESLint for all changed frontend and backend files — passed.
- Targeted analytics and subscription tests with disposable PostgreSQL — 18 passed.
- Full selected DB suite with disposable PostgreSQL — 119 passed.
- `pnpm build` — passed.
- `pnpm api:build` — passed.
- Full repository lint remains non-green for pre-existing unrelated issues and generated build output; backend lint retains 27 pre-existing errors. No changed file reported a lint error.
- An authenticated browser-level visual walkthrough was not performed in this environment. Contracts were verified through API integration tests, TypeScript checks, targeted linting, and production builds.

## Acceptance Criteria
- [x] Subscriber statistics match persisted records.
- [x] Unconfirmed and unsubscribed records follow the existing status rules.
- [x] Active growth uses a valid period-start baseline and reports unavailable growth when that baseline is zero.
- [x] New, unsubscribed, net, and active subscriber trends are distinguished and use persisted timestamps.
- [x] Recent subscription events use the existing audit log and mask subscriber emails.
- [x] Subscriber activity is restricted by server-side `subscriptions:read` authorization.
- [x] The existing subscriber-management page is linked; no management or email-sending flow was duplicated.
- [x] No missing subscription capability was claimed as implemented.

## Known Limitations
- Active subscriber history is reconstructed from `verifiedAt` and `unsubscribedAt`; it does not invent history before those lifecycle timestamps existed.
- Audit activity is available only for lifecycle events already recorded by the existing subscription system.
- Recent activity is capped at 20 events by the API and shows the latest 8 in the dashboard; it is not paginated or date-filtered.
- Emails are masked in dashboard activity. Full addresses remain visible only on the existing subscriber-management page for authorized administrators.
- Growth rate is unavailable when there were no active subscribers at the start of the selected period.

## Objective
Give the administrator a reliable overview of newsletter subscription activity and growth.

## Tasks

### 1. Audit the existing subscription system
Inspect whether subscriptions, confirmation, unsubscribe events, and status changes are already recorded.

Reuse the existing system.

### 2. Subscription summary
Where supported, show:
- Total subscriber records.
- Active or confirmed subscribers.
- New subscriptions during the selected period.
- Unconfirmed subscriptions.
- Unsubscribed records.
- Net subscriber growth.
- Growth rate when a valid comparison baseline exists.

### 3. Subscriber growth chart
Display subscription growth over time.

Clearly distinguish new subscriptions, active subscribers, and net growth.

### 4. Recent subscription activity
Show a useful summary of recent subscription events.

Protect subscriber email addresses and personal information.

### 5. Subscriber management
Connect to the existing subscriber-management page if available.

Do not duplicate subscription management or send unsolicited emails.

### Deliverables
- Subscription summary cards.
- Subscriber growth chart.
- Recent subscription activity.
- Link to subscriber management.
- Tests for status and date calculations.

### Acceptance Criteria
- Subscriber statistics match persisted records.
- Unconfirmed and unsubscribed records are handled according to existing rules.
- Subscriber information is restricted to authorized admin functionality.
- Missing subscription capabilities are reported honestly.

**Dependency:** Phases 3 and 4.

---

# Phase 8 — Recent Activity and Editorial Operations

**Status:** Completed
**Completed:** 2026-10-29
**Branch:** `feat/dashboard-analytics`
**Commit:** Not created; awaiting explicit user authorization.
**Notes:** Phase 8 reuses the existing audit log and comment records. It does not add a second activity store, fabricate background-job health, or expose private reader details.

## Implementation Summary
- Added a permission-filtered recent activity feed to `/admin`, covering article and magazine lifecycle events, category administration, comment submissions and moderation, subscription lifecycle events, and guest-conversation actions.
- Merged persisted audit events with comment submissions from the existing comments table, sorted by stored timestamps, and applied a bounded API limit.
- Scoped activity server-side by role permission: `content:manage`, `magazines:manage`, `comments:moderate`, `subscriptions:read`, and `messages:manage`.
- Added an editorial operations summary for drafts, articles in review, future and overdue schedules, pending comments, and reliably detectable media issues.
- Added links from every activity item and operation section to the relevant management page.
- Added loading, empty, error, retry, and permission-restricted states to the dashboard.
- Avoided exposing comment bodies, subscriber emails, guest identifiers, message contents, or private media details.

## Files Changed
- `backend/src/dashboard/activity.ts`: permission-aware activity definitions, audit/comment merge, title resolution, actors, timestamps, and admin links.
- `backend/src/dashboard/operations.ts`: permission-scoped draft, schedule, comment, media, and unavailable background-job summaries.
- `backend/src/routes/admin-dashboard.ts`: protected activity and operations endpoints with validated limits and `no-store`.
- `backend/tests/dashboard.test.ts`: authorization, role scoping, privacy, merging, ordering, and operations coverage.
- `backend/package.json`: added the dashboard integration test to the disposable-database suite.
- `lib/admin-api.ts`: dashboard activity and operations response types and client methods.
- `app/admin/page.tsx`: concurrent activity/operations loading, retry handling, session-expiry handling, and dashboard composition.
- `app/admin/_components/recent-activity.tsx`: activity feed with category labels, actors, links, skeleton, empty, and error states.
- `app/admin/_components/editorial-operations.tsx`: operational summary cards with permission-aware sections and links.
- `README.md`: documented dashboard features and endpoints.
- `adnvancePhases.md`: recorded Phase 8 completion and verification.

## Database and API Changes
- No database model, migration, index, stored-data, or dependency change was required.
- Added `GET /api/admin/dashboard/activity?limit=1..30`, protected by `requireAuth` and filtered per event using server-side role permissions. It returns merged persisted audit/comment activity with no private message, email, guest, or comment-body data.
- Added `GET /api/admin/dashboard/operations`, protected by `requireAuth`, returning only operational sections permitted for the current role.
- No existing endpoint, response field, permission, or dashboard feature was removed or weakened.

## Validation
- `pnpm typecheck` — passed.
- `pnpm api:typecheck` — passed.
- Targeted ESLint for every changed frontend and backend source/test file — passed.
- Targeted dashboard integration tests with disposable PostgreSQL — 4 passed.
- Full selected DB suite with disposable PostgreSQL — 123 passed across 11 files.
- `pnpm build` — passed.
- `pnpm api:build` — passed.
- Full repository lint remains non-green for pre-existing unrelated issues and generated build output; no changed file reported a lint error.
- An authenticated browser-level visual walkthrough was not performed in this environment. Contracts were verified through API integration tests, TypeScript checks, targeted linting, and production builds.

## Acceptance Criteria
- [x] Activity items reflect persisted audit events or persisted comment submissions.
- [x] Article, magazine, update, comment, subscription, and important administrative actions are represented where records exist.
- [x] Activity links open the relevant administration pages.
- [x] The feed is limited by the API and remains bounded with larger datasets.
- [x] Persisted timestamps are used and private visitor/message details are not exposed.
- [x] Drafts, upcoming and overdue schedules, pending comments, and detectable media issues are summarized from real records.
- [x] Unavailable background-job data is reported as unsupported rather than fabricated.
- [x] Dashboard loading, empty, error, retry, and permission-restricted states are available.
- [x] Existing dashboard analytics, navigation, and content management remain intact.

## Known Limitations
- Recent activity is capped at 30 events by the API and shows the latest 12 on `/admin`; it is not cursor-paginated or date-filtered.
- Audit coverage depends on events already recorded by existing services. Comment submissions come directly from the comments table because they do not have a separate audit event.
- Sensitive authentication and staff-management audit events are intentionally excluded because this editorial feed has no matching management destination.
- Failed background jobs cannot be reported because scheduling is currently in-process and job attempts are not persisted.
- Media checks validate persisted references and metadata, not remote object existence or file contents. Database constraints normally prevent a published magazine from having no file; the summary still surfaces inconsistent or detached references if present.

## Objective
Turn the dashboard into a daily control centre for the administrator.

## Tasks

### 1. Recent activity feed
Where records exist, display:
- Articles published.
- Magazines published.
- Content updated.
- Comments submitted.
- Comments hidden or restored.
- New subscriptions.
- Important administrative actions.

Use existing activity logs or audit records where possible.

### 2. Editorial workflow summary
Show relevant operational items such as:
- Drafts awaiting publication.
- Upcoming scheduled content.
- Comments pending moderation.
- Failed publication or media-processing jobs, if those systems exist.
- Content with missing or invalid media, where reliably detectable.

### 3. Navigation
Each activity item should link to the relevant admin page.

### 4. Performance and privacy
- Paginate or limit recent activity.
- Use real timestamps.
- Avoid exposing private visitor information.
- Do not duplicate an existing audit-log system unnecessarily.

### Deliverables
- Recent activity feed.
- Editorial task summaries.
- Links to relevant management pages.
- Appropriate empty states and tests.

### Acceptance Criteria
- Activity items reflect persisted events.
- Links open the correct management pages.
- Unavailable operational data is not fabricated.
- The feed remains responsive with larger datasets.

**Dependency:** Phases 3 and 4.

---

# Phase 9 — Individual Content Analytics Integration

**Status:** Completed
**Completed:** 2026-10-29
**Branch:** `feat/dashboard-analytics`
**Commit:** Not created; awaiting explicit user authorization.
**Notes:** Reuses the existing analytics service, tracking tables, and per-content endpoint. No competing view counter, new chart library, or database migration was introduced.

## Implementation Summary
- Completed the individual content analytics endpoint so one article or magazine returns views, likes, approved comments, shares, engagement actions, engagement rate, previous-period comparison, a UTC-bucketed time series, category context, and category performance.
- Reused `loadContentMetrics`, `getCategoryAnalytics`, the period resolver, and the existing content-view/content-share tables so dashboard and detail metrics share the same definitions.
- Added a dedicated `getContentAnalytics` service that returns totals plus a time series aligned to the selected period granularity (day, week, or month).
- Completed the individual content analytics page with view, like, comment, share, engagement-rate, and comparison cards; a views-over-time chart; an engagement summary; category performance; shares by platform; and loading, empty, error, and retry states.
- Preserved the `days` query parameter when navigating from dashboard rankings, most-viewed lists, most-commented lists, and recent-content lists into the detail page.
- Kept the existing article and magazine management routes and authorization model unchanged.

## Files Changed
- `backend/src/analytics/content-detail.ts`: new service for per-content totals and granularity-aligned time series, reusing `loadContentMetrics`.
- `backend/src/analytics/index.ts`: exports the new content analytics service.
- `backend/src/analytics/categories.ts`: adds category filtering and `getCategoryPerformance` so a content page can show its category context with the same rules as the category dashboard.
- `backend/src/routes/admin-analytics.ts`: extends `GET /api/admin/analytics/content/:contentType/:id`, retains the existing response fields, and reuses the shared services.
- `backend/tests/analytics.test.ts`: regression coverage for per-content likes, comments, shares, engagement rate, category performance, time-series buckets, validation, and authorization.
- `lib/admin-api.ts`: typed fields for the extended content analytics response.
- `app/admin/analytics/[contentType]/[id]/_content-analytics.tsx`: complete detail UI, URL-aware period selection, chart, category panel, and states.
- `adnvancePhases.md`: records Phase 9 completion and verification.

## Database and API Changes
- No model, migration, index, or stored-data change was required. Existing analytics indexes and tracking tables are reused.
- `GET /api/admin/analytics/content/:contentType/:id?days=1..365` now also returns `category`, `period`, `totalLikes`, `totalComments`, `engagementActions`, `engagementRate`, previous-period engagement values, change values, and `categoryPerformance`.
- `viewsByDay` now returns every bucket in the selected period (including zero-value buckets) with `views`, `likes`, `comments`, and `shares`, grouped by the period granularity. Existing fields (`totalViews`, `totalShares`, `previousViews`, `viewChange`, `viewChangePercent`, `sharesByPlatform`) remain available.
- The endpoint remains protected by `requireAuth` and `requirePermission("content:manage")` and continues to return `Cache-Control: no-store`.
- No public endpoint, existing admin endpoint, response field, or permission was removed or weakened.

## Validation
- `pnpm api:typecheck` — passed.
- `pnpm typecheck` — passed.
- Targeted backend ESLint for changed analytics, route, and test files — passed.
- Targeted frontend ESLint for the detail page and `lib/admin-api.ts` — passed.
- Targeted analytics suite against a disposable local PostgreSQL instance — 12 passed.
- Full selected DB suite (`pnpm api:test:db`) against a disposable local PostgreSQL instance — 123 passed across 11 files.
- `pnpm build` — passed.
- `pnpm api:build` — passed.
- The configured remote Aiven test database exceeded the suite's fixed 60-second `beforeAll` timeout during migration setup, so the disposable local PostgreSQL container was used for the integration runs. No application failure was involved.
- Authenticated browser-level visual verification was not performed in this environment; contracts were verified through API integration tests, TypeScript checks, targeted linting, and production builds.

## Objective
Connect dashboard rankings and lists to detailed analytics for individual articles, magazines, and other supported content types.

## Tasks

### 1. Integrate existing analytics
Reuse the individual content analytics feature where already implemented.

Do not build a competing view counter or duplicate analytics service.

### 2. Detailed content analytics
Display supported metrics such as:
- Total views.
- Views over time.
- Comments.
- Likes or reactions.
- Shares, if tracked.
- Engagement rate.
- Category performance.
- Publication date.
- Performance during the selected date range.

### 3. Navigation
Make content items clickable from:
- Top 20 rankings.
- Most-viewed content.
- Most-commented content.
- Category performance.
- Recent content lists.

### 4. Consistency
Use the same definitions and aggregation rules across the dashboard and individual analytics pages.

### Deliverables
- Consistent individual content analytics.
- Working navigation from dashboard sections.
- Reused analytics services and tracking.
- Regression tests.

### Acceptance Criteria
- [x] Each content item opens the correct analytics view.
- [x] Dashboard and individual analytics metrics agree.
- [x] Admin page visits do not count as public readership.
- [x] Existing article and magazine management continues working.

## Known Limitations
- Views, likes, comments, and shares can only be reported for periods after the tracking tables were introduced; earlier history cannot be reconstructed.
- Magazine content has no editorial category, so its category performance panel shows an explicit unavailable state.
- Category rows on the analytics dashboard still open the public category page because category performance lists categories, not individual content items. Individual content navigation is available from the Top 20 ranking, most-viewed, most-commented, and recent-content lists.
- Admin analytics and management pages do not contain the public view tracker; opening them creates no readership events. An administrator viewing a public article or magazine page is indistinguishable from any other reader and can be counted.
- The detail endpoint is restricted to staff with `content:manage`, consistent with the rest of the analytics dashboard.

**Dependency:** Phases 3, 5, and 6.

---

# Phase 10 — Performance, Security, Accessibility, and Final Verification

## Objective
Verify that the complete dashboard is accurate, secure, maintainable, and ready for deployment.

## Tasks

### 1. Analytics correctness
Verify:
- Published content totals.
- View totals.
- Engagement counts.
- Top 20 rankings.
- Category statistics.
- Subscription statistics.
- Date-range filtering.
- Comparison-period calculations.
- Empty-data behavior.

### 2. Security
Verify:
- Server-side administrator authorization.
- Input validation.
- No private analytics exposure.
- No subscriber information leakage.
- No raw tracking identifiers in responses.
- Appropriate rate limits.
- No secrets in source code or logs.

### 3. Performance
- Review database query efficiency.
- Review indexes.
- Avoid unnecessary repeated queries.
- Verify pagination.
- Check caching and invalidation where applicable.
- Test dashboard responsiveness with realistic data volumes.

### 4. Accessibility and responsive UI
Check:
- Keyboard navigation.
- Accessible labels.
- Chart readability.
- Loading and error states.
- Mobile and tablet layouts.
- Reduced-motion preferences where applicable.

### 5. Regression testing
Verify the dashboard has not broken:
- Admin authentication.
- Article and magazine creation and editing.
- Publishing and scheduling.
- Categories.
- Public content pages.
- View tracking.
- Comments and moderation.
- Newsletter subscriptions.
- Media storage and delivery.
- Social sharing.
- Existing admin navigation.

### 6. Final checks
Run the available:
- Lint checks.
- TypeScript checks.
- Automated tests.
- Database migration checks.
- Production build.

Fix issues caused by the implementation and rerun failed checks.

### Deliverables
- Final test report.
- Performance and security review.
- Metric documentation.
- Deployment and migration instructions.
- Updated `phases.md`.

### Acceptance Criteria
- All safely executable checks pass.
- Remaining external blockers are documented.
- No tests or security checks have been disabled to manufacture a successful result.
- Existing features remain functional.
- The dashboard uses real, consistently defined metrics.

**Dependency:** All previous phases.

---

# Implementation Order

Implement in this order:

1. Phase 1 — Codebase Audit and Analytics Architecture
2. Phase 2 — Analytics Data Foundation and View Tracking
3. Phase 3 — Backend Analytics Services and APIs
4. Phase 4 — Core Dashboard UI and Website Overview
5. Phase 5 — Engagement Trends and Top 20 Content
6. Phase 6 — Category Performance and Editorial Insights
7. Phase 7 — Newsletter Subscription Analytics
8. Phase 8 — Recent Activity and Editorial Operations
9. Phase 9 — Individual Content Analytics Integration
10. Phase 10 — Performance, Security, Accessibility, and Final Verification

Phases 5–9 depend on the shared analytics foundation. Implement them one at a time, even if some can technically be developed in parallel.

# Phase Completion Protocol

After each phase, the coding agent must report:

1. What was implemented.
2. Files changed.
3. Database migrations created or applied.
4. API endpoints added or updated.
5. Tests executed and their actual results.
6. Lint, TypeScript, and build status where applicable.
7. Any remaining limitations.
8. Confirmation that `phases.md` was updated.

The agent must stop after the requested phase and wait for authorization before continuing.