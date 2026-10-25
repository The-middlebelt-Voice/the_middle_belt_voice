# Project Architecture Skill

## Purpose
Define how the single-repository Middle Belt Voice platform is organized and how frontend, backend, database, realtime features, and providers work together.

## Context
The Middle Belt Voice is a public-interest political news and digital-magazine platform focused on Nigeria's Middle Belt. Readers do not create public accounts. They can browse, like and comment with abuse controls, message the admin, and subscribe to topics by email. Staff use protected accounts.

## Stack and boundaries
- Frontend: Next.js App Router, TypeScript, Tailwind CSS v4.
- Backend: Node.js, Express, TypeScript.
- Database: PostgreSQL with Sequelize unless the existing repository has a deliberate alternative.
- Realtime: Socket.IO.
- Tests: unit, integration, and end-to-end tests as appropriate.
- One Git repository can still deploy frontend and backend as separate services.
- Express owns authoritative business rules, permissions, validation, and persistent writes. Next.js owns the web experience and calls documented backend APIs.
- Avoid duplicate business logic in Next.js Route Handlers and Express. The browser must never connect directly to PostgreSQL.
- Socket events notify clients of changes; persisted records remain authoritative.

## Shared contracts
Document each feature's HTTP method/path, request and response shape, authentication/authorization, validation and error behavior, database effects, socket events, provider side effects, and tests. Do not silently break contracts used by another feature.

## Configuration and secrets
Validate required environment variables at startup. Keep real `.env` files out of Git; maintain `.env.example` with safe placeholders. Never expose secrets in client bundles, logs, errors, or public responses. Document whether each variable belongs to frontend or backend.

## Workflow
Read root `agent.md`, `phases.md`, and relevant skills; inspect repository, tests, dependencies, and Git status; plan only the requested phase; implement the smallest safe change; test; inspect the diff; update the tracker; commit/push according to repository rules; then stop.

## Completion
Verify behavior, permissions, failure paths, tests, type checks, lint, and build where configured. Document external setup that cannot be tested locally.

## Agent instructions
Preserve existing work and secrets. Never reset, force-push, or discard user changes. Do not claim an integration works unless tested; label unverified work clearly. Inspect existing conventions before moving files or introducing tooling.
