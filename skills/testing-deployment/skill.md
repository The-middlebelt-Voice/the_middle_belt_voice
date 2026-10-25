# Testing and Deployment Skill

## Purpose
Coordinate frontend verification and deployment readiness in the single repository.

## Before changes
Read root `agent.md` and `phases.md`, inspect package scripts and deployment config, and identify whether the requested phase affects frontend, backend, or both. Do not assume commands or hosting layout without checking the repository.

## Verification
Run focused tests first, then relevant unit/integration/E2E suites, type checks, lint, and production builds as configured. Verify API URLs, CORS, cookies, error handling, loading states, and frontend/backend contracts. Never claim a command passed if it was not run.

## Environment and secrets
Keep `.env` files out of version control and maintain safe `.env.example` files. Configure secrets through hosting settings. Never place backend secrets in public frontend variables. Use separate test and production resources.

## Deployment
Document the build/start commands and working directory for each service. If frontend and backend deploy separately, configure each service explicitly even though they share a repository. Review migrations before production deployment and back up data before risky changes. Do not use destructive reset commands on production.

## Smoke tests
Verify public homepage, article/category pages, magazine archive/reader, guest comments/likes, guest-to-admin messaging, admin login and permissions, email subscription verification/unsubscribe, uploads, and realtime notifications as applicable to the phase. Use test accounts and provider sandboxes.

## Completion
Record exactly which checks ran, deployment steps completed, external configuration still required, and any known limitations. Update the tracker only when acceptance criteria are met. Preserve existing user changes and stop after the requested phase.
