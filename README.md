# The Middle Belt Voice

The Middle Belt Voice is a digital news, public-affairs, blogging, and magazine
publishing platform focused on Nigeria's Middle Belt. The platform is being built
phase by phase from the roadmap in [`PHASES.md`](./PHASES.md).

Public readers browse content without creating accounts. Administrative staff
will use protected accounts for editorial management. The Express API is the
authoritative source for validation, authorization, and persistent writes.

## Current status

**Phase 1 - Project Foundation and Infrastructure.**

The frontend and API foundations are in place:

- Next.js App Router, TypeScript, and Tailwind CSS v4 frontend.
- Express and TypeScript API with validated configuration.
- Structured request logging with request IDs and secret redaction.
- Security headers, an explicit CORS allowlist, and request body limits.
- Consistent JSON not-found and error responses without internal details.
- Graceful API shutdown on `SIGINT` and `SIGTERM`.
- `GET /api/health` health endpoint.
- Frontend lint/type checks and API lint, type checks, and tests.
- Environment examples and protected local environment files.

Editorial, database, authentication, magazine, reader-interaction, messaging,
subscription, and administration features belong to later phases.

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS v4 |
| API | Node.js, Express, TypeScript |
| Database | PostgreSQL and Prisma (introduced in Phase 2) |
| Realtime | Socket.IO (later phase) |
| Package manager | pnpm 10 |
| API tests | Vitest and Supertest |

## Requirements

- Node.js 20.9 or newer (Node.js 20.20 is used locally).
- pnpm 10.
- PostgreSQL is not required until Phase 2.

## Repository layout

```text
.
├── app/                  Next.js App Router pages, layout, and styles
├── public/               Public static assets
├── backend/              Express TypeScript API
│   ├── src/
│   │   ├── config/       Environment validation and structured logger
│   │   ├── middleware/   Request logging, error handling, 404 handling
│   │   ├── routes/       API routes
│   │   ├── app.ts        Express app construction
│   │   └── server.ts     HTTP listener and graceful shutdown
│   └── tests/            API integration and configuration tests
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
| `NEXT_PUBLIC_API_BASE_URL` | Public API base URL used by the frontend | `http://localhost:4000/api` |
| `NEXT_PUBLIC_SITE_URL` | Canonical public site origin | `http://localhost:3000` |

Only values prefixed with `NEXT_PUBLIC_` may be exposed to the browser. Never
put backend secrets in those variables.

### API variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `4000` | API listener port |
| `API_PREFIX` | No | `/api` | Route prefix for API endpoints |
| `CORS_ORIGINS` | In production | `http://localhost:3000` in development | Comma-separated allowed frontend origins |
| `LOG_LEVEL` | No | `info` | `fatal`, `error`, `warn`, `info`, `debug`, `trace`, or `silent` |
| `REQUEST_BODY_LIMIT` | No | `1mb` | Maximum JSON or URL-encoded request body |
| `SHUTDOWN_TIMEOUT_MS` | No | `10000` | Graceful shutdown timeout |

API environment values are validated at startup. Invalid configuration stops the
process with a safe error message that does not echo secret values.

## Development

Run the frontend and API in separate terminals.

```bash
# Terminal 1 - Next.js at http://localhost:3000
pnpm dev

# Terminal 2 - Express API at http://localhost:4000
pnpm api:dev
```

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
| `pnpm api:dev` | Start the API in watch mode |
| `pnpm api:build` | Compile the API to `backend/dist` |
| `pnpm api:start` | Start the compiled API |
| `pnpm api:test` | Run API tests |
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
pnpm typecheck
pnpm lint
```

Run the full validation suite from the repository root:

```bash
pnpm check
```

The suite runs frontend type generation and type checking, frontend linting, API
type checking, API linting, API tests, the production frontend build, and the API
build. Database and external-provider checks are not part of Phase 1.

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

## Next phase

Phase 2 introduces PostgreSQL, Prisma, and the platform data model. Do not add
future-phase business features or delete the existing unrelated `backend/`
project without explicit approval.
