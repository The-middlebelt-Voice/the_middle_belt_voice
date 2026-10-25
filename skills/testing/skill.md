# Testing Skill

## Purpose
Establish reliable verification for the full-stack application.

## Test layers
- Unit tests: business rules, validation, formatting, and utility functions.
- Integration tests: API routes, database behavior, authorization, email/storage adapters, and transactions.
- Realtime tests: socket authorization, event delivery, reconnects, and unread state.
- Frontend/component tests: forms, rendering, navigation, loading/error states, and accessibility.
- End-to-end tests: critical reader and admin workflows where the setup supports them.

## Test data and environment
Use a dedicated test database and isolated provider fakes/sandboxes. Never run tests against production data or send test emails to real subscriber lists. Keep fixtures deterministic and clearly fictional. Do not commit secrets. Clean up created test records safely.

## Required scenarios
Cover happy paths, invalid input, missing/expired tokens, unauthorized access, duplicate requests, rate limits, empty states, provider failures, database failures, and concurrent operations for critical invariants. Test public endpoints cannot reveal drafts or private records.

## Quality rules
Tests should assert observable behavior, not implementation details. Avoid arbitrary sleeps for realtime tests; wait for explicit events with timeouts. Mock external providers at boundaries, but retain integration tests for critical provider contracts when feasible. Do not weaken or delete tests just to make a phase pass.

## Commands and reporting
Inspect package scripts and use the repository's actual commands. Run focused tests during development, then relevant suites, type checks, lint, and build. Report exactly what ran, what passed/failed, and anything not run. Do not claim checks passed if they were skipped.

## Completion
Add regression tests for bugs, update tests with API/schema changes, and document external/manual verification. A phase is complete only when its acceptance criteria and relevant checks are satisfied.
