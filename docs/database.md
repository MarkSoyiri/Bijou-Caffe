# Database

## Provider

MongoDB Atlas (configured via `MONGODB_URI`). Mongoose is used for schemas, validation, indexes, and timestamps.

## Collections / Models (Phase 1)

### users

Shared authentication identity for all roles.

| Field | Type | Notes |
|---|---|---|
| fullName | string | required, trimmed |
| email | string | required, unique, lowercase, indexed |
| phone | string \| null | optional |
| passwordHash | string \| null | select: false |
| role | enum | CUSTOMER, ADMIN, MANAGER, KITCHEN_STAFF, RIDER |
| accountStatus | enum | ACTIVE, SUSPENDED, DISABLED |
| createdAt/updatedAt | date | timestamps |

Indexes: unique `email`, `role`, `accountStatus`, compound `{role, accountStatus}`.

### sessions

DB-backed sessions for revocation and expiration.

| Field | Type | Notes |
|---|---|---|
| userId | ObjectId(User) | indexed |
| tokenHash | string | unique SHA-256 hash of cookie token |
| expiresAt | date | TTL index |
| revokedAt | date \| null | null = active |
| ipAddress | string \| null | metadata |
| userAgent | string \| null | metadata |

Indexes: `userId`, unique `tokenHash`, `revokedAt`, TTL on `expiresAt`.

### riders

Rider profile linked to `users`.

| Field | Type | Notes |
|---|---|---|
| userId | ObjectId(User) | unique |
| vehicleType | string \| null | optional |
| vehicleRegistration | string \| null | optional |
| availability | enum | OFFLINE, AVAILABLE, BUSY, SUSPENDED |
| accountStatus | enum | ACTIVE, SUSPENDED, DISABLED |

### adminUsers

Administrator/staff profile linked to `users`.

| Field | Type | Notes |
|---|---|---|
| userId | ObjectId(User) | unique |
| adminRole | enum | role assigned to admin-side user |
| permissions | string[] | permission config; ADMIN may include `*` in seed |
| accountStatus | enum | ACTIVE, SUSPENDED, DISABLED |

### businesssettings

Prepared for future operational settings. Singleton-style key `default`.

Fields include cafe info, contact, opening hours, delivery config, and dispatch settings.

### categories

| Field | Type | Notes |
|---|---|---|
| name | string | required |
| slug | string | required, unique, lowercase |
| description | string \| null | optional |
| image | string \| null | optional URL |
| displayOrder | number | sorting |
| isActive | boolean | public visibility |
| createdAt/updatedAt | date | timestamps |

### products

| Field | Type | Notes |
|---|---|---|
| name | string | required |
| slug | string | required, unique, lowercase |
| description | string \| null | optional |
| categoryId | ObjectId(Category) | required ref |
| images | string[] | image URLs |
| pricePesewas | number | integer pesewas (GHS) |
| availability | enum | AVAILABLE, UNAVAILABLE |
| featured | boolean | homepage/menu highlight |
| popular | boolean | menu highlight |
| customizationGroups | array | configurable option groups with price deltas |
| preparationNotes | string \| null | optional |
| createdAt/updatedAt | date | timestamps |

## Future Collections

Per spec: orders, deliveries, orderEvents, payments, reservations, promotions, notifications, auditLogs. Reserved module directories exist in the API.
