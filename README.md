# Bijou Caffe

Phase 1 foundation for the Bijou Caffe digital commerce and delivery platform.

This repository establishes the production-grade monorepo, shared types, backend foundation, secure session authentication, role-based access control, and initial portal layouts for:

- Customer storefront
- Administrator dashboard
- Delivery rider portal

## Technology Stack

- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, GSAP, Zustand, TanStack Query, Lucide
- **Backend**: Node.js, Express 5, TypeScript, MongoDB Atlas, Mongoose, Zod, Socket.IO, Pino
- **Shared**: pnpm workspaces, shared TypeScript types/schemas/constants
- **Testing**: Vitest, Supertest, mongodb-memory-server

## Project Structure

```text
bijou-caffe/
  apps/
    web/                # Next.js frontend
    api/                # Express API
  packages/
    shared/             # Shared types, schemas, constants
  docs/                 # Architecture and setup docs
  .env.example
  package.json
  pnpm-workspace.yaml
```

## Installation

```bash
pnpm install
```

## Environment Setup

1. Copy `.env.example` to `.env`.
2. Set required values, especially `MONGODB_URI` and `SESSION_SECRET`.
3. For local frontend/API integration, keep `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`.

See [.env.example](.env.example) and [docs/development-setup.md](docs/development-setup.md).

## Development Commands

```bash
pnpm dev          # Run web + api in parallel
pnpm dev:web      # Run Next.js web app
pnpm dev:api      # Run Express API
pnpm build        # Build shared, api, web
pnpm typecheck    # TypeScript checks
pnpm lint         # Lint checks
pnpm test         # Test suite
pnpm test:api     # API integration tests
pnpm seed:admin   # Create initial admin account
pnpm seed:rider   # Create initial rider account
pnpm seed:menu    # Seed verified categories (no fabricated product prices)
```

## Database Setup

- Create a MongoDB Atlas cluster and database user.
- Set `MONGODB_URI` in `.env`.
- Start the API; Mongoose connects on startup and validates required env vars.
- Use seed scripts for privileged accounts (no public admin/rider registration).

## API Endpoints (Phase 1 + 2)

- `GET /api/v1/health`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET /api/v1/menu`
- `GET /api/v1/menu/categories`
- `GET /api/v1/products`
- `GET /api/v1/products/:slug`

Protected foundation endpoints also exist for RBAC verification:

- `GET /api/v1/admin/me`
- `GET /api/v1/admin/dashboard`
- `GET /api/v1/admin/kitchen/orders`
- `GET /api/v1/admin/finance/summary`
- `GET /api/v1/rider/me`
- `GET /api/v1/rider/deliveries`

## Documentation

- [docs/architecture.md](docs/architecture.md)
- [docs/database.md](docs/database.md)
- [docs/authentication.md](docs/authentication.md)
- [docs/permissions.md](docs/permissions.md)
- [docs/development-setup.md](docs/development-setup.md)

## Deployment Preparation

- Set `NODE_ENV=production`, `COOKIE_SECURE=true`, strong `SESSION_SECRET`.
- Configure production `MONGODB_URI`, CORS origins, and HTTPS.
- Build with `pnpm build`.
- Run API with `pnpm --filter @bijou/api start`; run web with `pnpm --filter @bijou/web start`.
"# Bijou-Caffe" 
