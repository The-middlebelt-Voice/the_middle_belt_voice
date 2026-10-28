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
**Completed:** 2026-10-28  
**Branch:** main  
**Notes:** Uncommitted change: AGENTS.md only. No application code modified for this phase.

## Objective
Understand the existing application and create a safe, detailed implementation plan without prematurely building the complete dashboard.

## Implementation Summary
- Reviewed `AGENTS.md`, `advancedPhases.md`, `PHASES.md`, skills (`admin-dashboard`, `project-architecture`, `database`).
- Inspected Next.js 16 App Router frontend and Express/TS + Sequelize/Postgres backend (single repo).
- Audited admin auth/permissions, admin UI/routes, content models (Article, MagazineEdition, Category, Comment, GuestLike), subscriptions, notifications, conversations.
- Audited existing analytics/view-tracking: `ContentView` model + migration + associations; `POST /api/analytics/track` (published-only, visitorKey dedup 10s); `GET /api/admin/analytics/*` with `content:manage`; trackers on article/magazine pages; `app/admin/analytics/page.tsx`. Admin dashboard overview has no traffic metrics.
- Charting: custom div-based charts (no heavy chart lib). Reusable admin components exist.

## Audit Results

### Existing Metrics
| Metric | Source | Calculation | Reliability | Limitations |
| --- | --- | --- | --- | --- |
| Published content | articles/magazine_editions (status) | COUNT published | High | — |
| Draft/review/scheduled | Article.status | COUNT by status | High | — |
| Article/Magazine views | content_views + tracker | Events; visitorKey dedup 10s | Medium-High | Recent only (post-migration), dedup window not true UV, no bot filtering |
| Comments (pending/total) | comments | COUNT by status | High | — |
| Likes/reactions | guest_likes | COUNT per article | High | Anonymous only |
| Shares | — | Not tracked | None | Missing |
| Newsletter subscriptions | email_subscriptions | COUNT by status | High | Limited channel/source breakdown |
| Subscriber status changes | email_subscriptions timestamps/status | Inferred | Medium | No explicit change log |
| Publication timestamps | publishedAt | As-is | High | — |
| Categories | categories (isActive) | COUNT/relations | High | — |
| Recent admin activity | notifications/audit_logs | Query-based | High | Full feed not implemented as dashboard widget |

### Missing Capabilities
- Analytics service layer for aggregation/comparisons/caching
- Unified dashboard APIs (time-series, rankings with engagement rate, category analytics, subscription growth, editorial ops)
- Engagement rate definition/implementation
- True unique visitors (avoid invasive fingerprinting)
- Shares tracking
- Comparison-period calculations
- Optimized indexes for heavy aggregations
- Historical view reconstruction (impossible pre-migration)

### Proposed Metric Definitions
- **Published content:** Distinct published articles + magazines (publishedAt <= now or as applicable)
- **Total views:** content_views in period, published-only, exclude admin analytics loads, dedup rapid repeats (10s), count events (document as "page views"/deduplicated)
- **Engagement actions:** approved/public comments + guest likes + shares (when added)
- **Engagement rate:** (engagement actions / views) * 100; null/guard if views==0
- **Top-performing:** By views/engagement/engagement-rate with tie-breakers
- **Category engagement:** Aggregate by article.categoryId
- **Active subscribers:** email_subscriptions status='active' (exclude suppressed)
- **Subscriber growth:** Net/gross new vs churned in period
- **Comparison-period:** Equal-length previous period; safe % change

### Proposed Architecture
- **Backend:** Analytics service (`backend/src/services/analytics.ts`) with repository/aggregation methods, routes in admin/public analytics, use Sequelize with indexes/transactions, respect auth/permissions, no PII leakage.
- **Frontend:** Extend admin dashboard with cards/time-series/top-lists/category/subscription/activity; reuse existing components; real API data, loading/empty/error states; consistent with design system.
- **DB:** Use existing ContentView; add indexes only if needed (forward-only migrations). Preserve history.

### Dependencies
- Phase 2 depends on hardened tracking rules from Phase 1
- Phase 3 needs service/API contracts
- Phases 4-9 build on 2-3; Phase 10 verification

## Acceptance Criteria
- [x] Existing functionality understood
- [x] No unrelated implementation changes made
- [x] Architecture plan based on actual repository
- [x] Dependencies between future phases documented


---

# Phase 2 — Analytics Data Foundation and View Tracking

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
- Opening eligible content records a view according to the documented rules.
- Views persist across page refreshes and server restarts.
- Concurrent events do not cause lost increments.
- Duplicate frontend initialization does not incorrectly inflate counts.
- Existing public content pages continue working.

**Dependency:** Phase 1.

---

# Phase 3 — Backend Analytics Services and APIs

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
- Analytics APIs return accurate database-backed results.
- Date filtering works correctly.
- Unauthenticated visitors cannot access private dashboard data.
- Empty datasets return valid responses.
- Existing API contracts remain compatible.

**Dependency:** Phases 1 and 2.

---

# Phase 4 — Core Dashboard UI and Website Overview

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
- Each content item opens the correct analytics view.
- Dashboard and individual analytics metrics agree.
- Admin page visits do not count as public readership.
- Existing article and magazine management continues working.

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