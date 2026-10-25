# Database Skill

## Purpose
Maintain a reliable PostgreSQL data model and safe Sequelize workflows.

## Schema design
Inspect the current Sequelize models and migrations before changes. Model only approved requirements. Use explicit relations, appropriate nullability, unique constraints, indexes, and deletion behavior. Typical domains include staff accounts/roles, articles, categories, magazine editions, guest comments/likes, guest-admin conversations/messages, notifications, subscriptions, media metadata, and audit records.

## Integrity
Enforce critical invariants in the database as well as application code: unique slugs, unique email/topic subscriptions, unique guest/article likes where applicable, valid foreign keys, and required ownership relations. Use transactions for multi-record operations. Avoid storing derived counters as the only source of truth unless consistency is handled.

## Migrations
Create migrations with the project's installed Sequelize version and scripts. Never edit a migration that has already been applied in a shared/production environment unless the team has an explicit repair procedure. Do not run destructive resets against real data. Review generated SQL for drops, data loss, locking, and backfills. Keep migrations reversible where feasible and document unavoidable irreversible steps.

## Privacy and access
Store only necessary personal data. Define retention/deletion behavior for guest contact details, messages, subscriptions, and audit data. Never expose database credentials to the browser. Avoid returning raw database rows from APIs.

## Performance
Index fields used for filtering, joining, sorting, uniqueness, and frequent lookups. Use pagination and avoid N+1 query patterns. Add indexes based on query patterns rather than indiscriminately. Use transactions and connection pooling appropriate to the deployment platform.

## Testing and completion
Test migrations against a disposable/test database, constraints, cascades, transactions, and important query paths. Update seed data only with clearly fictional development fixtures. Never run destructive database commands without verifying the target environment and explicit approval.
