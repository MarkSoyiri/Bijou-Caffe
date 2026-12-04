# Development Setup

## Prerequisites

- Node.js 20+ (tested with Node 22)
- pnpm 11+
- MongoDB Atlas connection string (or local MongoDB for development)

## Install

```bash
pnpm install
```

## Environment

Copy `.env.example` to `.env` at the repository root and fill required values.

Required for API startup:

- `MONGODB_URI`
- `SESSION_SECRET` (minimum 32 chars; strong random value in production)

Common local values:

```env
NODE_ENV=development
API_PORT=4000
API_HOST=0.0.0.0
MONGODB_URI=mongodb+srv://...
CORS_ORIGINS=http://localhost:3000
SESSION_SECRET=replace-with-a-long-random-secret-at-least-32-chars
SESSION_COOKIE_NAME=bijou.sid
SESSION_TTL_DAYS=7
COOKIE_SECURE=false
COOKIE_SAMESITE=lax
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Run

```bash
# Both apps
pnpm dev

# Individually
pnpm dev:api
pnpm dev:web
```

- Web: http://localhost:3000
- API: http://localhost:4000/api/v1

## Provision Accounts

```bash
pnpm seed:admin
pnpm seed:rider
```

Scripts can be run interactively or with `SEED_ADMIN_*` / `SEED_RIDER_*` environment variables.

## Quality Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Tests

API integration tests use Vitest, Supertest, and mongodb-memory-server. No external MongoDB is required for the test run.

```bash
pnpm test:api
```

## Production Notes

- Set `NODE_ENV=production`.
- Set `COOKIE_SECURE=true`.
- Use a strong `SESSION_SECRET`.
- Use HTTPS.
- Configure CORS origins explicitly.
- Provide real MongoDB Atlas credentials and backups.
