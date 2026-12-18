# Bijou Caffe — Payments & Orders (Paystack)

This document describes how orders, Paystack payments, verification, retries, cancellation, and expiry work in the current codebase.

## Key files

**Web (frontend)**
- `apps/web/components/storefront/checkout-page-client.tsx` — checkout form, creates order + starts Paystack payment.
- `apps/web/components/storefront/checkout-verify-client.tsx` — payment verification/callback screen (retry/cancel UI).
- `apps/web/app/(storefront)/checkout/verify/page.tsx` — verify page route.

**API (backend)**
- `apps/api/src/modules/orders/order.routes.ts` — customer order/payment routes.
- `apps/api/src/modules/orders/order.controller.ts` — checkout/verify/retry/cancel/webhook handlers.
- `apps/api/src/modules/orders/order.service.ts` — order creation, Paystack init/verify, retries, cancellation, expiry, reconciliation.
- `apps/api/src/modules/orders/order.model.ts` — order schema (items, totals, payment, attempts, status history).
- `apps/api/src/modules/payments/paystack.service.ts` — Paystack initialize/verify/webhook signature helpers.

## Order + payment flow (normal)

1. **Customer places checkout (authenticated)**
   - Frontend sends `POST /api/v1/orders/checkout`.
   - Backend validates payload, prices items, validates promotion (if any), creates an `Order` with:
     - `orderStatus = PENDING_PAYMENT`
     - `payment.status = PENDING`
     - a unique `payment.reference` (Paystack transaction reference)
     - a payment attempt record (`payment.attempts[]`)
   - Backend initializes Paystack transaction (`initializeTransaction`) with amount (pesewas), email, metadata, callback URL.
   - Backend stores Paystack `authorizationUrl`/`accessCode` on the order attempt.
   - Frontend redirects customer to Paystack `authorizationUrl`.

2. **Customer pays on Paystack**
   - Paystack processes payment.
   - Paystack redirects browser to callback URL:
     - `/checkout/verify?reference=<paymentReference>`

3. **Frontend verify page (callback)**
   - Reads `reference` (or `trxref`) from URL.
   - Calls `GET /api/v1/orders/verify?reference=...` (server-side verification).
   - Polls a few times if payment is still pending.
   - Shows: confirmed / pending / not completed / cancelled / error.
   - For unpaid pending orders, shows **Retry Payment** (primary) and **Cancel Order** (secondary).

4. **Backend verification (source of truth)**
   - `GET /orders/verify` calls `applyPaymentVerification(reference)`.
   - Backend verifies transaction with Paystack API (`verifyTransaction`), checks currency/amount.
   - Backend updates payment attempt + order payment status.
   - If Paystack confirms success:
     - `payment.status = SUCCESS`
     - `orderStatus` moves `PENDING_PAYMENT -> AWAITING_CONFIRMATION` (if still pending payment)
     - delivery record is ensured (`ensureDeliveryForOrder`) for delivery orders
   - If not successful (failed/abandoned/pending), order remains unpaid (not sent to kitchen fulfilment).

5. **Webhook (authoritative async confirmation)**
   - Paystack webhook endpoint: `POST /api/v1/webhooks/paystack`
   - Signature is verified using Paystack secret (`x-paystack-signature` + raw body HMAC).
   - Webhook payload is processed by `handlePaystackWebhook()` which calls `applyPaymentVerification()`.
   - Webhook is idempotent/safe to retry: already-processed/successful orders are not downgraded.

## Important safety rules

- Frontend redirect/callback is **not** trusted as payment success.
- Server-side Paystack verification + webhook signature verification are authoritative.
- A successful payment is not discarded silently.
- Unpaid orders do not enter kitchen fulfilment (fulfilment/delivery is created on successful confirmation).
- Payment references are unique per attempt.
- Verification is amount/currency checked against the order.

## Payment statuses (typical)

- `PENDING` — payment initialized / not confirmed yet.
- `SUCCESS` — Paystack confirmed payment (amount/currency matched).
- `FAILED` — payment failed.
- `ABANDONED` — customer abandoned/cancelled checkout or attempt was abandoned.

## Order statuses (payment-related)

- `PENDING_PAYMENT` — order created, awaiting successful payment.
- `AWAITING_CONFIRMATION` — payment confirmed, awaiting confirmation/next operations step.
- `CANCELLED` — cancelled (customer/admin/system expiry). Unpaid cancelled orders cannot be retried.
- Other fulfilment statuses continue after confirmation (`CONFIRMED`, `PREPARING`, etc.).

## Payment cancellation / not completed

When a customer cancels on Paystack, closes checkout, or payment fails:

- They may return to `/checkout/verify?reference=...` (or not).
- Frontend calls server-side verify endpoint.
- Backend verifies with Paystack; if not successful, order remains unpaid (`PENDING_PAYMENT` with failed/abandoned/pending attempt status).
- UI shows **“Payment not completed”** and keeps the order saved for retry.
- No kitchen fulfilment is triggered for unpaid orders.

Special cases:
- **Browser closed / abandoned:** order remains unpaid; can be retried until expired/cancelled.
- **Still processing:** verify may return pending; UI polls briefly and tells user to refresh/wait/retry.
- **Webhook arrives before redirect:** verify sees already-confirmed success and shows confirmed.
- **Webhook arrives after cancellation redirect:** server/webhook reconciliation confirms success if Paystack actually captured payment (redirect does not override success).

## Retry payment

Endpoint: `POST /api/v1/orders/:reference/retry-payment` (auth required, order owner only)

How it works:
- Reuses the existing order (no duplicate order).
- Only allowed when order is unpaid and eligible (`PENDING_PAYMENT`, not paid/cancelled/completed).
- If a previous attempt is still pending and very recent (< 60s) with an authorization URL, backend may reuse that attempt to avoid duplicate Paystack sessions.
- Otherwise backend creates a **new unique Paystack transaction reference** and a new attempt record.
- Initializes a new Paystack transaction and returns `authorizationUrl`.
- Each attempt is verified independently by reference.
- Promotion reservation is handled safely when retrying (release old/re-reserve new reference where possible; locked order amount is preserved).

Frontend:
- “Retry Payment” button on verify screen calls retry endpoint and redirects to new Paystack authorization URL.

## Customer cancel unpaid order

Endpoint: `POST /api/v1/orders/:reference/cancel` (auth required, order owner only)

How it works:
- Allowed only for the owner’s unpaid `PENDING_PAYMENT` order.
- If already paid: cannot cancel via this endpoint.
- If a payment attempt is very recent/still processing (< 2 min), backend blocks cancellation and asks user to wait/refresh status.
- On cancel:
  - order becomes `CANCELLED`
  - status history records “Cancelled by customer before payment completion”
  - pending attempt/payment is marked abandoned locally
  - promotion reservation is released (best effort)
- Prevents further retries.

Reconciliation note:
- If Paystack later confirms a successful payment for a reference tied to a cancelled order, backend records payment `SUCCESS` and adds a status-history note for admin review/refund; it does **not** silently discard the successful payment and does not duplicate fulfilment.

## Unpaid order expiry

Config:
- `UNPAID_ORDER_EXPIRY_MINUTES` (default: `120`, minimum enforced: `15`)

Behaviour:
- Stale unpaid pending orders can be expired (marked `CANCELLED` with expiry history note).
- Expiry is applied opportunistically on retry/cancel access and via admin stale-reconcile operation.
- Orders with a very recent in-flight pending attempt are not expired immediately.
- Paid orders are never expired.
- Expired orders cannot be retried.

Admin/ops trigger:
- `POST /api/v1/admin/orders/payments/reconcile-stale` (admin permission) reconciles stale pending Paystack payments and also runs unpaid-order expiry. Returns reconciliation + expiry result.

## Admin visibility

Admin order/payment views use existing order/payment fields:
- `payment.status` (`PENDING`/`SUCCESS`/`FAILED`/`ABANDONED`)
- `orderStatus` (`PENDING_PAYMENT`, `CANCELLED`, `AWAITING_CONFIRMATION`, etc.)
- payment attempts/refunds and status history (where exposed by existing admin endpoints)

This allows admins to distinguish paid, pending, failed/abandoned attempts, and cancelled/expired unpaid orders.

## API endpoints (summary)

Customer (auth required unless noted):
- `POST /api/v1/orders/checkout` — create order + initialize Paystack payment
- `GET /api/v1/orders/verify?reference=...` — verify Paystack payment (optional auth; response sanitized for non-owner)
- `POST /api/v1/orders/:reference/retry-payment` — retry unpaid order payment (new attempt/reference)
- `POST /api/v1/orders/:reference/cancel` — cancel own unpaid pending order
- `GET /api/v1/orders/tracking/:reference` — track order

Webhook:
- `POST /api/v1/webhooks/paystack` — Paystack webhook (signature-verified)

Admin:
- `POST /api/v1/admin/orders/payments/reconcile-stale` — reconcile stale pending payments + expire stale unpaid orders

## Manual test checklist

1. Cancel Paystack checkout and return to verify page.
2. Close Paystack checkout window before completing.
3. Fail a payment (declined card) and retry.
4. Retry successfully after failure/abandon.
5. Attempt retry on already-paid order (should be blocked).
6. Attempt retry/cancel on cancelled order (should be blocked).
7. Webhook arrives before redirect (verify shows success).
8. Webhook arrives after cancellation redirect (success reconciled if captured).
9. Duplicate webhook/retry verification (no duplicate fulfilment / no downgrade).
10. Unpaid order expiry (`UNPAID_ORDER_EXPIRY_MINUTES`) blocks retry/cancel as expired.
11. Successful payment concurrent with cancellation is reconciled (payment not silently lost).