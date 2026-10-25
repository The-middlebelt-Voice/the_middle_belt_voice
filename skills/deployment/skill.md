# Deployment Skill

## Purpose
Deploy and operate The Middle Belt Voice safely from a single repository.

## Deployment model
The repository may contain both Next.js and Express while frontend and backend run as separate services. Document build commands, working directories, health checks, environment variables, migrations, and service dependencies. Do not assume one host will automatically build the correct application from a monorepo-style layout.

## Environment configuration
Maintain `.env.example` with names and safe placeholders. Configure production secrets through the hosting provider's secret manager. Validate required variables at startup. Use separate development, test, and production resources. Never commit real credentials or put backend secrets in `NEXT_PUBLIC_*` variables.

## Database and migrations
Back up production data before risky changes. Run reviewed migrations as a controlled deployment step, not an accidental side effect of every app boot. Avoid destructive resets. Document rollback/forward-fix procedures and compatibility between app versions and schema changes.

## Reliability
Configure health/readiness endpoints, structured logs, request IDs, error monitoring, resource limits, and graceful shutdown. Use HTTPS, correct CORS origins, secure cookies, and production-safe error responses. Configure provider webhooks with verified signatures and stable public endpoints. Set up SPF/DKIM/DMARC for email delivery when applicable.

## Storage and realtime
Configure object storage policies without exposing private credentials. Verify signed URLs and public/private access. If multiple backend instances are used, plan Socket.IO cross-instance delivery (for example a Redis adapter) and ensure persistent state remains in the database.

## Launch checklist
Verify production URLs, environment variables, database migrations, admin bootstrap process, auth/session settings, CORS, email sending domain, webhooks, file permissions, backups, monitoring, and smoke tests. Avoid deploying seeded fake news or development credentials.

## Completion
Document deploy commands, health checks, external setup, known limitations, rollback plan, and monitoring owner. Report external steps that cannot be completed from the repository rather than claiming them done.
