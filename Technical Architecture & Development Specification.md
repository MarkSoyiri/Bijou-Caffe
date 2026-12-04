# BIJOU CAFFE
## Technical Architecture & Development Specification

**Project:** Bijou Caffe Digital Commerce & Delivery Platform  
**Location:** Bomso, Kumasi, Ghana  
**Platform:** Responsive web application / Progressive Web App (PWA)  
**Architecture:** Three role-based portals, one shared backend  
**Status:** Approved architecture and development specification

---

# 1. PROJECT VISION

Build a premium, fully functional digital platform for Bijou Caffe that combines:

- Restaurant website and digital brand experience.
- Online food ordering and checkout.
- Restaurant administration and kitchen management.
- Internal delivery rider management.
- Delivery tracking and verification.
- Reservations and promotions.
- Customer management and business analytics.

The application must combine a premium, editorial food-brand experience with reliable restaurant operations.

The platform must not be a static website or a frontend-only demonstration. All important actions must connect to persistent backend functionality.

# 2. SYSTEM ARCHITECTURE

Use one application with three separate role-based interfaces.

## 2.1 Customer Portal

Route: `/`

Responsibilities:
- Discover the café and its products.
- Browse the menu.
- Customize and order food.
- Complete payments.
- Choose delivery or pickup.
- Track orders.
- Manage customer information.
- Make reservations.
- View order history.

## 2.2 Administrator Portal

Route: `/admin`

Responsibilities:
- Manage orders and customers.
- Manage menu and categories.
- Manage food preparation.
- Manage riders and delivery assignments.
- Monitor payments.
- Manage reservations.
- Manage promotions.
- Configure delivery fees and service areas.
- View analytics and reports.
- Configure business operations.

## 2.3 Delivery Rider Portal

Route: `/rider`

Responsibilities:
- Secure rider authentication.
- Manage availability.
- Receive delivery assignments.
- Accept or decline assignments.
- Confirm arrival at the café.
- Confirm package collection.
- Navigate to customer locations.
- Update delivery progress.
- Verify delivery PINs.
- Report delivery problems.
- View completed deliveries and history.

Each portal must have its own layout, navigation, access permissions and user experience.

All three portals must communicate with the same backend and database.

# 3. RECOMMENDED TECHNOLOGY STACK

## Frontend

- Next.js with App Router.
- React.
- TypeScript.
- Tailwind CSS.
- Framer Motion.
- GSAP for advanced scroll animations.
- Three.js / React Three Fiber for selected 3D food experiences.
- TanStack Query for server-state management.
- Zustand for shopping cart and lightweight client state.

## Backend

- Node.js.
- Express.js.
- TypeScript.
- MongoDB Atlas.
- Mongoose.
- Socket.IO for real-time communication.
- Zod for request validation.

## Integrations

- Paystack for Mobile Money and card payments.
- Cloudinary for food photography and media.
- Google Maps Platform for maps, directions and optional live delivery tracking.
- Firebase Cloud Messaging or supported Web Push for notifications.
- Email and SMS provider integrations for transactional notifications.

## Deployment

- Vercel for the Next.js frontend.
- Render, Railway or another suitable Node.js hosting provider for the backend.
- MongoDB Atlas for persistent database storage.
- Cloudinary for image storage.

Production deployment must use HTTPS, secure environment variables, automated backups and separate staging and production configurations.

# 4. USER AUTHENTICATION AND PERMISSIONS

Implement role-based access control.

Supported roles:

- CUSTOMER
- ADMIN
- MANAGER
- KITCHEN_STAFF
- RIDER

ADMIN, MANAGER and KITCHEN_STAFF are administrator-side operational roles with different permissions.

## Customer authentication

- Registration using name, phone number and email where provided.
- Login and secure logout.
- Password reset.
- Saved delivery addresses.
- Order history.
- Guest checkout where permitted.

## Administrator authentication

- Secure administrator login.
- Strong password requirements.
- Session management.
- Optional two-factor authentication.
- Role and permission management.
- Audit logs for sensitive actions.

Never allow public administrator registration.

## Rider authentication

- Rider accounts created by authorized administrators.
- Secure login and logout.
- Rider profile and contact details.
- Availability status.
- Account activation and suspension.
- Session revocation when an account is disabled.

Riders must never be able to access administrator or customer management functions.

# 5. CUSTOMER PORTAL SPECIFICATION

## 5.1 Homepage

Design direction:

- Preserve Bijou Caffe's original brand identity.
- Green, white and black colour palette.
- Elegant editorial serif display typography.
- Clean modern sans-serif body typography.
- High-quality food photography.
- Cinematic but lightweight animations.
- Selective interactive 3D food experiences.

Homepage sections:

1. Hero experience.
2. Signature dishes.
3. Explore the menu.
4. Popular products.
5. Coffee and drinks.
6. Special promotions.
7. Bijou experience and events.
8. Gallery.
9. Location and opening hours.
10. Contact and footer.

## 5.2 Menu

Menu categories must be managed dynamically through the administrator dashboard.

Initial categories identified from the available Bolt Food screenshots:

- Main Plates.
- Quick Plates.
- Drinks.

The catalogue must support additional categories.

Each product must support:

- Product name.
- Description.
- Category.
- Product images.
- Current price.
- Availability.
- Popular or featured label.
- Dietary and allergen information where supplied.
- Product customization options.
- Preparation notes.
- Display ordering.

Product prices must be stored as monetary values in a consistent currency representation, preferably integer pesewas, and displayed in GH₵.

The initial menu data extracted from the supplied screenshots can be seeded into the catalogue. Bolt Food prices must be treated as reference prices until Bijou confirms its direct website pricing.

## 5.3 Product Details

Each product must have a dedicated detail interaction.

Features:

- Product photograph.
- Name and description.
- Price.
- Quantity selector.
- Available customizations.
- Special instructions.
- Add-to-cart action.

Customization options must be configurable rather than hardcoded.

Examples include choosing chicken or beef where the café confirms that the option is available.

## 5.4 Shopping Cart

Features:

- Add products.
- Remove products.
- Change quantities.
- Edit customization selections.
- Calculate subtotal.
- Calculate applicable delivery charges.
- Apply valid promotions.
- Display final payable amount.

Cart calculations must be validated by the backend during checkout.

## 5.5 Checkout

Checkout fields:

- Customer name.
- Phone number.
- Email where applicable.
- Fulfilment method.
- Delivery address when applicable.
- Delivery instructions.
- Payment method.
- Order summary.

Fulfilment options:

- DELIVERY.
- PICKUP.

Delivery addresses must support a map pin or accurate location description, landmark and customer instructions.

The system must not accept delivery orders outside configured service areas unless an administrator authorizes an exception.

## 5.6 Payment

Integrate Paystack.

Supported payment methods depend on the customer's available Paystack checkout options, including Mobile Money and cards.

Payment workflow:

1. Customer submits checkout.
2. Backend creates a pending order.
3. Backend initializes Paystack payment.
4. Customer completes payment.
5. Backend verifies payment using the provider.
6. Webhook confirmation is processed securely.
7. Payment status is updated.
8. Order becomes available for administrator processing.

Never trust frontend payment-success messages.

Implement:
- Payment reference uniqueness.
- Webhook signature validation.
- Idempotent webhook processing.
- Transaction logging.
- Refund tracking.
- Payment reconciliation.

Allow other payment methods only when explicitly enabled by the café.

## 5.7 Customer Order Tracking

Customers must see a chronological order timeline.

Statuses:

- Awaiting payment.
- Order received.
- Confirmed.
- Preparing.
- Ready for collection.
- Rider assigned.
- Rider accepted.
- Collected.
- Out for delivery.
- Delivered.
- Cancelled.
- Delivery failed.

Pickup orders must follow a separate collection workflow.

Tracking must update in real time through Socket.IO, with a polling fallback.

Customers must be able to view:

- Order reference.
- Items ordered.
- Payment status.
- Current order status.
- Status history.
- Rider assignment once available.
- Estimated delivery information when supported by actual data.
- Delivery PIN instructions.
- Support contact information.

## 5.8 Customer Accounts

Features:

- Personal information.
- Phone number.
- Saved addresses.
- Previous orders.
- Reorder.
- Reservation history.
- Notification preferences.

Allow customers to check out as guests if the café chooses to enable guest checkout.

# 6. ADMINISTRATOR PORTAL SPECIFICATION

## 6.1 Dashboard Overview

Display:

- Today's orders.
- Total sales.
- Confirmed orders.
- Orders being prepared.
- Orders awaiting riders.
- Active deliveries.
- Completed deliveries.
- Cancelled orders.
- Revenue summaries.
- Popular menu products.
- Rider availability.

Analytics must use real database information, not hardcoded demonstration figures.

## 6.2 Order Management

Order management must be the administrator's primary operational workspace.

Features:

- Incoming order notifications.
- Order details.
- Customer information.
- Ordered products.
- Customizations.
- Payment verification status.
- Fulfilment type.
- Delivery address.
- Order notes.
- Order status management.
- Cancellation and rejection reasons.

Use clear order views or workflow columns:

- New.
- Confirmed.
- Preparing.
- Ready.
- Rider Assignment.
- Delivering.
- Completed.
- Exceptions.

Administrators must not be able to mark an unpaid online order as paid without an authorized reconciliation process.

## 6.3 Kitchen Management

Provide a dedicated kitchen display.

Features:

- Live incoming orders.
- Order preparation queue.
- Item quantities.
- Special instructions.
- Order timestamps.
- Preparation status.
- Ready-for-collection action.

Kitchen staff must be able to update preparation statuses without accessing payment administration or sensitive customer information.

## 6.4 Rider Management

Administrators can:

- Create rider accounts.
- Edit rider information.
- Activate or suspend riders.
- View rider availability.
- View current assignments.
- View delivery history.
- View completed deliveries.
- View delivery performance.
- Manually assign riders.
- Reassign deliveries.
- Configure automatic assignment.

Rider records should include:

- Name.
- Phone number.
- Account credentials.
- Vehicle type.
- Vehicle registration where relevant.
- Availability.
- Account status.
- Assigned deliveries.
- Performance statistics.

## 6.5 Delivery Dispatch

Support two dispatch modes.

### Automatic assignment

When an order is marked READY_FOR_PICKUP:

1. Backend checks active riders.
2. Filters riders who are online and eligible.
3. Checks their active workload.
4. Considers proximity when location information is available.
5. Calculates an assignment recommendation.
6. Creates a time-limited delivery offer.
7. Notifies the selected rider.
8. Waits for rider acceptance.
9. Assigns the rider upon acceptance.
10. Tries another eligible rider or escalates to admin if declined or expired.

The system must not assign an unavailable or suspended rider.

### Manual assignment

Administrators can:

- Open a ready delivery.
- View available riders.
- See rider availability and workload.
- Select a rider.
- Send the assignment.
- Reassign when necessary.

Manual overrides must be recorded in the audit history.

### Assignment settings

Provide configurable settings:

- Automatic dispatch enabled/disabled.
- Offer expiration duration.
- Maximum active deliveries per rider.
- Rider selection criteria.
- Manual override permissions.

The administrator must always be able to intervene.

## 6.6 Delivery Monitoring

Provide an active delivery dashboard.

Display:

- Order reference.
- Customer.
- Rider.
- Assignment status.
- Collection status.
- Delivery status.
- Last known rider location where tracking is enabled.
- Last location update time.
- Delivery exceptions.

Provide a map for active GPS-enabled deliveries.

# 7. DELIVERY RIDER PORTAL SPECIFICATION

The rider portal must be mobile-first and installable as a PWA.

Its interface must prioritize large touch targets, clear instructions and minimal navigation.

## 7.1 Rider Dashboard

Display:

- Online/offline toggle.
- New delivery offers.
- Current delivery.
- Upcoming or queued assignments.
- Completed deliveries.
- Delivery history.
- Daily performance.

A rider cannot receive new assignments when offline or suspended.

## 7.2 Availability

Availability states:

- OFFLINE.
- AVAILABLE.
- BUSY.
- SUSPENDED.

A rider should only be marked available when logged in and explicitly online.

## 7.3 Delivery Assignment

When an offer arrives, display:

- Order reference.
- Pickup location.
- Delivery destination.
- General delivery information.
- Assignment expiry countdown.
- Accept button.
- Decline button with optional reason.

Riders must only see the customer information needed to fulfil their active deliveries.

## 7.4 Collection Workflow

After accepting:

1. Rider confirms intention to collect.
2. Rider navigates to Bijou Caffe.
3. Rider confirms arrival.
4. Café staff verifies the order.
5. Café staff confirms package handover.
6. Rider confirms collection.
7. Backend validates both confirmations.
8. Delivery moves to OUT_FOR_DELIVERY.

A rider must not be able to independently claim collection before the café has confirmed handover.

## 7.5 Navigation

Provide:

- Delivery destination.
- Map preview.
- Open-in-Google-Maps navigation.
- Address and landmark.
- Customer delivery instructions.
- Customer contact action.

Do not expose a customer's address to unrelated riders.

## 7.6 Optional Live GPS Tracking

Live tracking must be optional.

When enabled:

1. Rider explicitly grants location permission.
2. Tracking starts only for an active delivery or approved shift policy.
3. Location updates are sent to the backend at configurable intervals.
4. Customer receives access to the active delivery location.
5. Administrator sees the active rider location.
6. Tracking stops when delivery is completed or cancelled.

If location permission is denied or unavailable, status-based delivery tracking must continue to work.

Do not depend on continuous background GPS tracking as a guaranteed PWA capability. Mobile browser and operating system restrictions must be respected.

## 7.7 Delivery Confirmation

Use a four-digit customer delivery PIN.

Workflow:

1. Backend generates a cryptographically secure PIN.
2. PIN is delivered to the customer through an appropriate notification channel.
3. Rider arrives at the destination.
4. Customer provides the PIN.
5. Rider submits the PIN.
6. Backend verifies it.
7. Backend marks the delivery completed.
8. Customer and administrator receive confirmation.

Implement:
- PIN expiration.
- Attempt limits.
- Rate limiting.
- Secure PIN storage using a hash.
- Administrative exception handling.

Do not expose the PIN to the rider before customer handover.

## 7.8 Failed Delivery

Provide structured failure reasons:

- Customer unreachable.
- Incorrect address.
- Customer unavailable.
- Customer refused order.
- Vehicle issue.
- Other.

The rider must submit a description where appropriate.

Failed deliveries must enter an administrator review workflow. They must not automatically become completed or disappear from the delivery queue.

# 8. ORDER AND DELIVERY STATE MACHINE

Use centralized backend-controlled status transitions.

## Main order statuses

PENDING_PAYMENT  
AWAITING_CONFIRMATION  
CONFIRMED  
PREPARING  
READY_FOR_PICKUP  
RIDER_ASSIGNED  
RIDER_ACCEPTED  
COLLECTED  
OUT_FOR_DELIVERY  
DELIVERED  
CANCELLED  
DELIVERY_FAILED

## Pickup workflow

AWAITING_CONFIRMATION  
→ CONFIRMED  
→ PREPARING  
→ READY_FOR_PICKUP  
→ CUSTOMER_COLLECTED  
→ COMPLETED

## Delivery workflow

AWAITING_CONFIRMATION  
→ CONFIRMED  
→ PREPARING  
→ READY_FOR_PICKUP  
→ RIDER_ASSIGNED  
→ RIDER_ACCEPTED  
→ COLLECTED  
→ OUT_FOR_DELIVERY  
→ DELIVERED

All transitions must be validated by the backend.

Every transition must create an immutable order event containing:

- Order ID.
- Previous status.
- New status.
- Actor ID.
- Actor role.
- Timestamp.
- Relevant notes.
- Optional reason.

Never allow arbitrary status changes from the frontend.

# 9. DATABASE DESIGN

Use MongoDB with Mongoose.

Recommended collections:

## users

Customer profiles and account information.

## adminUsers

Administrator accounts and role permissions.

## riders

Rider profiles, availability, vehicle information and account status.

## products

Product name, description, category, images, prices, options and availability.

## categories

Menu categories, display order and visibility.

## orders

Order reference, customer details, products, pricing, fulfilment method, payment status and order status.

Store an immutable snapshot of product names, prices and customization selections inside each order so later menu edits cannot alter historical orders.

## deliveries

Order reference, rider ID, assignment information, pickup and destination details, collection confirmations, GPS tracking configuration and delivery completion information.

## orderEvents

Chronological record of all order and delivery status changes.

## payments

Provider, payment reference, amount, currency, payment status, verification details and refund records.

## reservations

Customer, date, time, guest count, special requests and reservation status.

## promotions

Promotion code, discount type, discount value, start/end dates, usage limits and eligibility.

## notifications

Recipient, notification type, content, delivery channel and delivery status.

## auditLogs

Administrative actions, permission changes, rider management and financial adjustments.

## businessSettings

Opening hours, delivery areas, delivery charges, contact details, dispatch settings and feature toggles.

# 10. API ARCHITECTURE

Use versioned REST endpoints under `/api/v1`.

## Customer endpoints

- `GET /api/v1/menu`
- `GET /api/v1/menu/categories`
- `GET /api/v1/products/:id`
- `POST /api/v1/cart/validate`
- `POST /api/v1/orders`
- `GET /api/v1/orders/:reference`
- `GET /api/v1/orders/:reference/tracking`
- `GET /api/v1/customers/me/orders`
- `POST /api/v1/payments/initialize`
- `GET /api/v1/payments/:reference/verify`
- `POST /api/v1/reservations`
- `GET /api/v1/reservations/me`

## Administrator endpoints

- `GET /api/v1/admin/dashboard`
- `GET /api/v1/admin/orders`
- `PATCH /api/v1/admin/orders/:id/status`
- `POST /api/v1/admin/orders/:id/assign-rider`
- `POST /api/v1/admin/orders/:id/reassign-rider`
- `GET /api/v1/admin/riders`
- `POST /api/v1/admin/riders`
- `PATCH /api/v1/admin/riders/:id`
- `GET /api/v1/admin/deliveries`
- `GET /api/v1/admin/analytics`
- `POST /api/v1/admin/products`
- `PATCH /api/v1/admin/products/:id`
- `DELETE /api/v1/admin/products/:id`
- `POST /api/v1/admin/promotions`
- `GET /api/v1/admin/reservations`

## Rider endpoints

- `GET /api/v1/rider/dashboard`
- `PATCH /api/v1/rider/availability`
- `GET /api/v1/rider/offers`
- `POST /api/v1/rider/offers/:id/accept`
- `POST /api/v1/rider/offers/:id/decline`
- `POST /api/v1/rider/deliveries/:id/arrived`
- `POST /api/v1/rider/deliveries/:id/collected`
- `POST /api/v1/rider/deliveries/:id/location`
- `POST /api/v1/rider/deliveries/:id/out-for-delivery`
- `POST /api/v1/rider/deliveries/:id/verify-pin`
- `POST /api/v1/rider/deliveries/:id/report-failure`
- `GET /api/v1/rider/history`

## Payment webhooks

- `POST /api/v1/webhooks/paystack`

Webhook requests must be signature-verified and processed idempotently.

All sensitive routes must enforce authorization and validate request payloads.

# 11. REAL-TIME COMMUNICATION

Use Socket.IO.

Recommended event names:

Customer:
- `order:created`
- `order:confirmed`
- `order:preparing`
- `order:ready`
- `delivery:assigned`
- `delivery:collected`
- `delivery:out_for_delivery`
- `delivery:location_updated`
- `delivery:delivered`
- `order:cancelled`

Administrator:
- `admin:new_order`
- `admin:payment_received`
- `admin:rider_status_changed`
- `admin:delivery_updated`
- `admin:delivery_exception`

Rider:
- `rider:new_offer`
- `rider:offer_expired`
- `rider:assignment_cancelled`
- `rider:delivery_updated`

Socket rooms must be authorized on the backend.

Customers may subscribe only to their own orders. Riders may subscribe only to their own assignments. Administrators may access operational events according to their permissions.

Real-time messages are notifications of state changes, not the authoritative source of truth. The database remains authoritative.

# 12. NOTIFICATION SYSTEM

Support:

- In-app notifications.
- Browser push notifications where supported.
- Email notifications.
- SMS notifications where configured.

Important events:

Customer:
- Order received.
- Payment confirmed.
- Order accepted.
- Food preparation started.
- Food ready.
- Rider assigned.
- Order collected.
- Out for delivery.
- Delivery completed.
- Delivery exception.

Rider:
- New assignment.
- Assignment expiry.
- Assignment cancellation.
- Delivery instructions updated.

Administrator:
- New order.
- Payment confirmation.
- Rider acceptance.
- Rider collection.
- Delivery completion.
- Failed delivery.
- Unassigned ready order.

Notification failure must not prevent the underlying order transaction from succeeding.

Use a persistent notification queue or transactional outbox pattern so events can be retried safely.

# 13. SECURITY AND RELIABILITY

Implement:

- Password hashing using Argon2id or an appropriate secure alternative.
- Secure HTTP-only session cookies.
- CSRF protection where applicable.
- Rate limiting.
- Input validation.
- Role-based authorization.
- Ownership checks.
- Secure file upload validation.
- Webhook signature verification.
- Audit logging.
- Database backup procedures.
- Environment variable protection.
- HTTPS.
- Secure error handling.
- Protection against duplicate order submissions.
- Idempotent payment and delivery actions.

Never trust customer-supplied prices, delivery fees, payment status or rider status transitions.

Sensitive personal information must only be visible to authorized roles.

GPS location should be collected only for legitimate operational purposes, with clear permission and appropriate retention controls.

The system should follow applicable Ghanaian data protection requirements.

# 14. DELIVERY BUSINESS RULES

- Only active Bijou riders may accept deliveries.
- Only available riders can receive new assignments.
- Riders must accept offers before becoming assigned.
- Assignment offers expire after a configurable period.
- Administrators can manually assign or reassign riders.
- A rider cannot collect an order before it is ready.
- Café staff must confirm package handover.
- Riders must verify customer delivery PINs.
- Failed deliveries require an explanation.
- Only authorized administrators can resolve delivery exceptions.
- Pickup orders must not enter the rider dispatch system.
- Completed deliveries cannot be casually reopened.
- Any authorized correction must create an audit record.

# 15. DESIGN SYSTEM

The website must preserve Bijou Caffe's visual identity.

## Brand colours

- Primary green: sampled from the supplied promotional artwork, approximately `#7ACD5D`.
- Rich black: `#080808`.
- White: `#FFFFFF`.
- Warm cream: `#E8D8BD`.
- Espresso: `#35200F`.

These are starting design tokens and should be refined against the original brand assets.

## Typography

- Display: high-contrast editorial serif, with a suitable Didone/Bodoni-style web font.
- Body: modern sans-serif such as Manrope or DM Sans.
- Large expressive headings.
- Carefully controlled font weights and spacing.

## Animation

- GSAP for cinematic scroll sequences.
- Framer Motion for interactions.
- React Three Fiber for selected 3D scenes.
- Lightweight image and video animations as fallbacks.

Do not make the interface dependent on 3D rendering.

Respect reduced-motion preferences.

Optimize the mobile experience, image delivery and page loading.

## Portal-specific design

Customer:
Premium editorial café experience.

Administrator:
Professional operational dashboard with clear tables, status indicators and efficient workflows.

Rider:
Minimal mobile-first interface with large controls, high contrast and simple navigation.

# 16. PROJECT DIRECTORY STRUCTURE

Recommended monorepo:

bijou-caffe/
  apps/
    web/
      app/
        (storefront)/
        admin/
        rider/
        account/
        checkout/
        tracking/
      components/
      features/
      hooks/
      lib/
      stores/
      styles/

    api/
      src/
        modules/
          auth/
          users/
          products/
          categories/
          orders/
          payments/
          deliveries/
          riders/
          reservations/
          promotions/
          notifications/
          analytics/
          settings/
        middleware/
        sockets/
        jobs/
        config/
        utils/
        app.ts
        server.ts

  packages/
    shared/
      types/
      schemas/
      constants/
      utilities/

  docs/
    architecture.md
    api.md
    database.md
    workflows.md
    deployment.md

  .env.example
  README.md

Keep business logic out of frontend components. Use shared validation schemas and typed API contracts where practical.

# 17. IMPLEMENTATION PHASES

## Phase 1 — Foundation

- Initialize repository.
- Configure frontend and backend.
- Configure MongoDB.
- Establish shared TypeScript types.
- Implement authentication.
- Implement roles and permissions.
- Configure deployment environments.

Acceptance criteria:
All three user types can authenticate and access only their authorized portals.

## Phase 2 — Customer storefront

- Build the homepage.
- Establish the design system.
- Build responsive navigation.
- Build menu categories.
- Build product details.
- Implement cart.
- Implement checkout.
- Add customer accounts.

Acceptance criteria:
Customers can browse actual products, build a cart and submit a valid order.

## Phase 3 — Payments and orders

- Integrate Paystack.
- Implement payment initialization.
- Verify payments server-side.
- Implement webhook handling.
- Build order management.
- Implement order history.
- Implement cancellation rules.

Acceptance criteria:
A real payment can be securely verified and its associated order persisted without duplicate processing.

## Phase 4 — Administrator and kitchen

- Build dashboard.
- Build incoming orders.
- Implement order state machine.
- Build kitchen display.
- Implement product management.
- Implement promotions.
- Implement reservation management.

Acceptance criteria:
Administrators can manage orders from confirmation through preparation and readiness.

## Phase 5 — Rider management and dispatch

- Build rider authentication.
- Build rider dashboard.
- Implement availability.
- Implement automatic dispatch.
- Implement manual dispatch.
- Implement assignment acceptance and expiry.
- Implement café collection confirmation.
- Implement delivery PIN.
- Implement failed delivery handling.

Acceptance criteria:
A real order can be assigned to a registered rider, collected and successfully delivered with verification.

## Phase 6 — Tracking and notifications

- Implement Socket.IO.
- Implement customer tracking.
- Implement rider location updates.
- Implement optional live map.
- Implement push notifications.
- Implement SMS/email integrations.

Acceptance criteria:
Customer and administrator interfaces receive authorized updates as order and delivery statuses change.

## Phase 7 — Quality assurance

- Test all role permissions.
- Test payment failures.
- Test duplicate webhooks.
- Test order cancellation.
- Test rider rejection.
- Test assignment expiry.
- Test rider reassignment.
- Test collection confirmation.
- Test incorrect delivery PINs.
- Test failed deliveries.
- Test poor network connectivity.
- Test mobile responsiveness.
- Test accessibility.
- Test performance.

## Phase 8 — Production launch

- Configure production domain.
- Configure production database.
- Configure payment credentials.
- Configure notification services.
- Configure backups.
- Configure monitoring.
- Seed verified menu data.
- Create initial administrator account.
- Register Bijou's riders.
- Conduct real-world pilot deliveries.

# 18. PRODUCTION ACCEPTANCE CRITERIA

The platform is not considered production-ready until:

1. All three portals function independently and communicate correctly.
2. All important information persists in the database.
3. Payment verification works with real provider callbacks.
4. Duplicate payment callbacks cannot create duplicate orders or payments.
5. Administrators can manage the entire order lifecycle.
6. Kitchen staff can process preparation queues.
7. Riders can accept and complete assignments.
8. Manual and automatic rider assignment both work.
9. Delivery PIN verification works securely.
10. Failed deliveries can be investigated and resolved.
11. Customers receive accurate order updates.
12. Optional GPS tracking works on supported devices.
13. The application remains functional when live GPS is unavailable.
14. Security and access controls are tested.
15. All core workflows work on mobile and desktop.

A successful visual demonstration alone does not satisfy these requirements.

# 19. DEVELOPMENT PRINCIPLES

- Build real functionality, not simulated buttons.
- Never hardcode production menu information.
- Never trust frontend payment calculations.
- Never allow unauthorized status transitions.
- Never expose rider or customer private information unnecessarily.
- Preserve historical order and payment records.
- Keep administrator and rider actions auditable.
- Use database transactions or appropriate atomic operations for critical workflows.
- Design for unreliable mobile networks.
- Keep the storefront fast and visually impressive.
- Do not compromise functionality to achieve animation effects.

# FINAL PROJECT OBJECTIVE

Deliver a complete, secure, scalable and visually distinctive digital platform for Bijou Caffe.

The customer should have an exceptional ordering experience.

The administrator should have complete operational control.

The delivery rider should have an efficient, straightforward delivery workflow.

All three must operate through one reliable backend, with accurate data, real-time communication and verifiable transactions.