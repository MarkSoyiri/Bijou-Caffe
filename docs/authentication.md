# Authentication

## Strategy

Phase 1 uses secure server-side sessions with HTTP-only cookies.

- **Password hashing**: Argon2id (`argon2` package).
- **Session token**: 48-byte random token, base64url encoded, sent in HTTP-only cookie.
- **Session storage**: Only SHA-256 token hash stored in MongoDB; raw token is never persisted.
- **Expiration**: `SESSION_TTL_DAYS` controls cookie max-age and session `expiresAt`.
- **Revocation**: Logout sets `revokedAt`; auth middleware rejects revoked/expired sessions.
- **Suspension**: Login rejects inactive accounts; existing sessions are rejected when account status is not ACTIVE.

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Customer registration only. Creates CUSTOMER user and session. |
| POST | `/api/v1/auth/login` | Public | Authenticates any active role; sets session cookie. |
| POST | `/api/v1/auth/logout` | Public/session | Revokes current session if present and clears cookie. |
| GET | `/api/v1/auth/me` | Authenticated | Returns current authenticated user. |

## Cookie Settings

Configured by env vars:

- `SESSION_COOKIE_NAME` (default `bijou.sid`)
- `SESSION_TTL_DAYS`
- `COOKIE_SECURE` (must be true in production)
- `COOKIE_SAMESITE` (`lax`/`strict`/`none`)

Cookies are `httpOnly`, `path=/`. Frontend requests use `credentials: "include"`.

## Provisioning Privileged Accounts

Admin and rider accounts are not publicly registerable.

- `pnpm seed:admin` - interactive or env-driven admin provisioning.
- `pnpm seed:rider` - interactive or env-driven rider provisioning.

Scripts require DB env configuration and never hardcode passwords. For non-interactive use, set `SEED_ADMIN_*` / `SEED_RIDER_*` env vars.
