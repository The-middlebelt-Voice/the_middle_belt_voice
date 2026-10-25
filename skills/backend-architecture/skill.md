# Backend Architecture Skill

## Purpose
Set conventions for the Express + TypeScript API.

## Responsibilities
The backend owns business logic, validation, authorization, database writes, moderation rules, email orchestration, media authorization, and persistent realtime state. Never rely on the frontend for security.

## Application structure
Follow the current repository conventions. Group modules by feature and separate routes/controllers, validation schemas, services, and data access where useful. Avoid excessive abstraction, circular imports, and duplicate implementations. Keep Express app construction separate from the server listener when practical so tests can import the app without binding a port.

## Middleware and operations
Register security middleware, request IDs, parsers with size limits, CORS, rate limits, routes, not-found handling, and centralized error handling in deliberate order. Validate environment variables at startup. Use structured logs with correlation IDs. Health/readiness endpoints must not disclose secrets. Handle graceful shutdown and close database/socket resources.

## TypeScript and API
Use strict types and schemas for body, params, and query strings. Treat all external input as untrusted. Avoid `any`, unchecked casts, and returning raw ORM objects containing internal fields. Use consistent response/error formats and stable status codes. Version API routes if the project contract requires it.

## Reliability
Use transactions for related database changes. Handle uniqueness conflicts and expected domain errors explicitly. Do not report success before the authoritative write succeeds. Use timeouts and retries only when safe and bounded. External providers should be wrapped in adapters.

## Security and testing
Enforce authorization on every protected route. Apply request size limits, CORS policy, rate limits, secure headers, and safe logging. Test validation, permissions, expected errors, transactions, and critical failure paths. Run type checks, lint, tests, and build where configured.

## Completion
Inspect current conventions before restructuring. Preserve existing APIs unless the phase explicitly changes them, update contracts/tests together, and implement only the requested phase.
