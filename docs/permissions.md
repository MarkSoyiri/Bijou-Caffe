# Permissions

## Roles

| Role | Description |
|---|---|
| CUSTOMER | Customer storefront user. |
| ADMIN | Full operational access. |
| MANAGER | Operational management permissions; no financial admin by default. |
| KITCHEN_STAFF | Kitchen order visibility and preparation updates; no financial admin. |
| RIDER | Own rider profile and assigned delivery actions. |

## Enforcement

- Backend middleware enforces authentication (`authenticate`) and authorization (`requireRoles`, `requirePermission`).
- Frontend guards are UX only; they do not grant access.
- Account suspension blocks login and invalidates active sessions on next authenticated request.

## Permission Map (Phase 1)

Defined in `packages/shared/src/constants/permissions.ts`.

- **CUSTOMER**: `profile:read:self`, `orders:read:self`, `reservations:read:self`
- **RIDER**: `profile:read:self`, `rider:profile:read:self`, `rider:deliveries:read:self`, `rider:deliveries:update:self`
- **KITCHEN_STAFF**: `profile:read:self`, `kitchen:orders:read`, `kitchen:orders:update`
- **MANAGER**: operational admin permissions including orders/products/riders/deliveries/settings read/manage as configured; includes kitchen permissions; excludes financial admin.
- **ADMIN**: all permissions.

## Protected Foundation Endpoints

| Endpoint | Allowed |
|---|---|
| `GET /api/v1/auth/me` | Any authenticated active user |
| `GET /api/v1/admin/me` | ADMIN, MANAGER, KITCHEN_STAFF |
| `GET /api/v1/admin/dashboard` | ADMIN with `admin:dashboard:read` |
| `GET /api/v1/admin/kitchen/orders` | Roles with `kitchen:orders:read` |
| `GET /api/v1/admin/finance/summary` | Roles with `admin:financial:read` (ADMIN) |
| `GET /api/v1/rider/me` | RIDER with `rider:profile:read:self` |
| `GET /api/v1/rider/deliveries` | RIDER with `rider:deliveries:read:self` |

## Cross-user Access

Phase 1 has no user-resource-by-id endpoints beyond session identity. `/auth/me` returns only the current session user. Future resource endpoints must include ownership checks.
