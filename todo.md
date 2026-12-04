# BIJOU CAFFE — Owner TODO

Manual actions/items you need to handle yourself.

## 1. Environment & Secrets

- [ ] Create/update `.env` from `.env.example` with real values (do not commit secrets).
- [ ] Set a strong `SESSION_SECRET` (32+ chars).
- [ ] Set `MONGODB_URI` to your MongoDB Atlas/local database.
- [ ] Set `CORS_ORIGINS` to your real web origins (comma-separated).
- [ ] Set `APP_BASE_URL` and `NEXT_PUBLIC_APP_URL` to your web URL.
- [ ] Set `NEXT_PUBLIC_API_URL` to your API base URL (e.g. `https://api.example.com/api/v1`).
- [ ] In production, set `NODE_ENV=production`, `COOKIE_SECURE=true`, and use HTTPS.

## 2. Paystack Setup (Phase 3)

- [ ] Create/confirm your Paystack business account.
- [ ] Enable required payment channels on Paystack: MTN Mobile Money, Telecel Cash, AT Money (where supported), cards, and any other channels you want.
- [ ] Get **test** keys first and set in API `.env`:
  - [ ] `PAYSTACK_SECRET_KEY`
  - [ ] `PAYSTACK_PUBLIC_KEY` (optional record)
  - [ ] `PAYSTACK_BASE_URL=https://api.paystack.co`
- [ ] Configure Paystack webhook URL to: `https://<your-api-domain>/api/v1/payments/webhook/paystack`
- [ ] Confirm webhook events are delivered (at minimum `charge.success`; also handle failed/abandoned in Paystack dashboard as needed).
- [ ] Confirm account currency is **GHS** and amounts are processed in pesewas.
- [ ] Run end-to-end Paystack **test mode** checks before going live:
  - [ ] Successful Mobile Money payment
  - [ ] Successful card payment
  - [ ] Failed payment
  - [ ] Pending/delayed Mobile Money confirmation
  - [ ] Abandoned transaction
  - [ ] Duplicate webhook delivery / replay
  - [ ] Verify browser redirect does not mark order paid without backend verification
- [ ] After testing, replace test keys with **live** Paystack keys and re-test critical flows.

## 3. Data & Business Configuration

- [ ] Provide verified BIJOU menu data (products, prices, descriptions, images, customizations, availability). No fabricated menu data should be seeded.
- [ ] Add/confirm delivery settings in `BusinessSettings` (delivery enabled, base fee, service areas) through the intended admin/config flow or seed/script.
- [ ] Confirm pickup location/contact details used in orders.
- [ ] Review order status workflow with operations staff (kitchen/rider/admin) before Phase 4 UI rollout.

## 4. Brand Assets & Content

- [ ] Provide official BIJOU logo files (SVG/PNG) and favicon/app icons.
- [ ] Replace Unsplash/demo placeholder images with original BIJOU Caffe photos.
- [ ] Provide verified contact details, address, opening hours, social links, and reservation info.
- [ ] Add legal/policy pages/content: Privacy, Terms, refund/cancellation policy (if applicable).

## 5. Production Readiness / Security

- [ ] Add CSRF protection for cookie-authenticated mutations before production cross-site deployment.
- [ ] Move rate limiting to a shared store (e.g., Redis) for multi-instance production.
- [ ] Configure production logging/monitoring/alerts (API errors, webhook failures, payment verification failures).
- [ ] Set up backups and restore process for MongoDB.
- [ ] Review CORS allowlist and cookie/security headers for production domains.
- [ ] Run security review/penetration checks on auth, checkout, webhook, and admin endpoints.

## 6. Notifications & Operations (Follow-up)

- [ ] Choose and configure real notification providers (SMS/email/push/WhatsApp as desired).
- [ ] Wire notification providers into `apps/api/src/modules/notifications/notification.service.ts`.
- [ ] Define customer notification templates for: payment successful, order received, confirmed, preparing, ready for pickup, rider assigned, out for delivery, delivered.
- [ ] Decide staff notification flow for new/failed/stuck orders.

## 7. Product/Feature Decisions

- [ ] Decide whether to support guest order lookup by reference + phone/email (recommended for secure guest tracking).
- [ ] Decide delivery fee model (flat, area-based, distance-based) and implement rules if needed.
- [ ] Decide pickup scheduling rules/slots if pickup time selection should be enforced.
- [ ] Decide whether to add server-side checkout idempotency keys for duplicate POST retries.
- [ ] Plan Phase 4 admin/kitchen dashboard UI and Phase 5 rider dispatch/live tracking.
