# Architecture

## Overview

Bijou Caffe is a pnpm workspace monorepo with three role-based portals sharing one backend and one MongoDB database.

## Workspace Layout

- `apps/web` - Next.js App Router frontend (customer storefront, admin portal, rider portal).
- `apps/api` - Express 5 + TypeScript API, MongoDB/Mongoose, Socket.IO foundation.
- `packages/shared` - Shared TypeScript types, Zod schemas, role/permission/status constants.
- `docs` - Project documentation.

## Frontend

- **Framework**: Next.js (App Router), React, TypeScript.
- **Styling**: Tailwind CSS with Bijou design tokens.
- **State**: TanStack Query for server state, Zustand available for client/cart state.
- **Animation**: Framer Motion and GSAP installed for later phases.
- **Route groups**:
  - `(storefront)` - customer-facing routes (`/`, `/menu`, `/cart`, `/checkout`, `/account`, `/tracking/[reference]`).
  - `admin/(portal)` - protected admin/staff portal routes; `admin/login` is public.
  - `rider/(portal)` - protected rider portal routes; `rider/login` is public.
  - `(auth)` - customer login/register.

Frontend route guards are UX-only. Backend authorization is authoritative.

## Backend

- **Runtime**: Node.js, Express 5, TypeScript.
- **Validation**: Zod request validation and environment validation on startup.
- **Data**: MongoDB Atlas via Mongoose.
- **Realtime**: Socket.IO server attached to HTTP server (foundation only).
- **Security**: Helmet, CORS allowlist with credentials, rate limiting, HTTP-only session cookies, Argon2id password hashing.
- **Errors**: Centralized error handler returning `{ ok: false, error: { code, message, details? } }`.
- **Logging**: Pino structured logging.

## Module Boundaries

`apps/api/src/modules` contains domain modules. Phase 1 implements foundation + auth:

- Implemented: `auth`, `users`, `admins`, `riders`, `settings` (model/foundation).
- Reserved placeholders: `products`, `categories`, `orders`, `payments`, `deliveries`, `reservations`, `notifications`.

## Key Decisions

- **Session-based auth**: Random session token stored in HTTP-only cookie; only SHA-256 hash stored in DB. Supports expiration and revocation.
- **Shared identity**: `User` holds credentials and role. `AdminUser` and `Rider` are role-specific profile records referencing `User`.
- **No public privileged registration**: Customers can register publicly. Admin/rider accounts are provisioned by secure CLI scripts or future authorized admin flows.
- **Money representation**: Design docs and shared conventions use integer pesewas for future monetary values; Phase 1 does not implement payments.
