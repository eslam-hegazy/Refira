# Refira (ريفيرا)

Performance-based affiliate platform (CPA) connecting medical & aesthetic clinics with bloggers/content creators.
Clinics pay a commission **only for confirmed, completed patient visits**.

---

## Brand
| Item | Value |
|---|---|
| Primary | Deep Teal `#0F4C5C` |
| Accent (CTAs) | Gold `#F59E0B` |
| Backgrounds | `#FFFFFF`, `#F8FAFC` |
| Font | Cairo / IBM Plex Sans Arabic |
| Direction | RTL, Arabic-first (AR + EN supported) |

---

## Tech Stack
- **Frontend:** React 19 (Vite) + Tailwind CSS v4 + TypeScript, React Router, React Hook Form + Zod, Axios
- **Backend:** Java 21, Spring Boot 3.4.x, Spring Data JPA, **MySQL 8**, Flyway, Springdoc OpenAPI / Swagger
- **Dashboard extras:** Spring Security + JWT (Access + `HttpOnly` Refresh Cookie with rotation), Role + Permission RBAC, TanStack Table, Recharts, QR Scanner (`html5-qrcode`)
- **Website extras:** QR Code generator (downloadable image + copyable booking code/OTP)

---

## Repository Layout
```
Refira/
├── brand/                  Logo files & brand guidelines
├── docs/                   Deployment guide, DB map, API/Swagger conventions
├── infra/                  Nginx configs, deploy scripts
│
├── landing/                Phase 1 (LIVE): pre-launch lead collection
│   ├── landing-frontend/   React: one-page site (sections/*), deployed on Vercel
│   └── landing-backend/    Spring (:8081): POST /api/v1/public/leads, deployed on Railway
│
├── dashboard/              Phase 2 (NEXT): multi-role management & core schema owner
│   ├── dashboard-frontend/ React: unified login + role-based dashboards
│   └── dashboard-backend/  Spring (:8083): auth, RBAC, core schema, bookings, QR/OTP, wallets, ledger, strikes
│
├── website/                Phase 3: public marketplace & fast patient booking
│   ├── website-frontend/   React: home, offers, offer details, booking + QR/OTP success screen
│   └── website-backend/    Spring (:8082): public offers, affiliate click tracking, bookings (ddl-auto: validate)
│
└── mobile/                 FUTURE (not started): React Native / Expo app consuming the same APIs
```

---

## Database Ownership (MySQL 8 — Single Schema `refira`)
All services share one MySQL 8 schema named **`refira`**:
- **`landing-backend` (Active):** owns `landing_leads` and `landing_lead_social_accounts` using default Flyway table (`flyway_schema_history`).
- **`dashboard-backend` (Core Owner):** single owner of all core, financial, audit, and anti-bypass tables using a **separate Flyway history table** (`spring.flyway.table: flyway_history_dashboard`) so it coexists cleanly with `landing-backend` on the same schema.
- **`website-backend`:** uses `ddl-auto: validate` and **never** alters the schema.

### Core Tables (Owned by `dashboard-backend`)
- **Config & Auth:** `platform_settings`, `users`, `refresh_tokens`
- **Marketplace & Clinics:** `clinics`, `clinic_staff`, `services`, `affiliate_links`
- **Bookings & Audit:** `bookings`, `booking_audit_logs`, `clinic_violations`
- **Financials:** `wallets`, `ledger_transactions`, `clinic_settlements`, `payout_requests`

---

## Authentication, Registration & Extensible Roles (RBAC)
- **Login:** Single unified `/login` screen using **Email + Password** (`POST /api/v1/auth/login`). The backend resolves the user's role/permissions from the database and the frontend auto-redirects to the matching workspace.
- **Registration:**
  - **Doctor & Blogger:** Can either be converted/approved by Admin from `landing_leads` (with a temporary password and `must_change_password = true`) **or** self-register via `/register` (2 tabs: Doctor/Clinic | Blogger) into `PENDING_APPROVAL` status until verified by Admin.
  - **Receptionist:** Never self-registers; created directly by the **Doctor** inside `doctor/staff` and automatically bound to the doctor's `clinic_id`.
  - **Admin / Internal Staff:** Seeded or created by `SUPER_ADMIN` only.
- **Extensible RBAC:** Built with Role + granular Permissions (`@PreAuthorize`) so adding future roles (e.g., `FINANCE_ADMIN`, `SUPPORT_AGENT`, `CLINIC_MANAGER`) requires zero architectural refactoring.
- **Current 4 Core Roles:**
  1. **`SUPER_ADMIN`:** Reviews Landing leads & approves/converts accounts, approves clinics (with `license_number` verification) & service price/commission changes, manages `platform_settings`, reviews disputes & clinic strikes, approves clinic settlements & blogger payouts, views immutable audit logs.
  2. **`DOCTOR` (Clinic Owner):** Manages clinic profile, creates/edits/pauses `services` (sets price, `max_daily_bookings`, and **blogger commission % >= Admin's minimum floor**), manages `clinic_staff` (Receptionists), views **all Receptionist bookings/call notes**, sees **KPI cards + Recharts weekly/monthly completed patients graph**, and submits settlement/top-up transfers.
  3. **`RECEPTIONIST`:** Mobile-friendly `Bookings Queue` for their clinic only; quick call (`tel:`) & WhatsApp follow-up buttons; updates follow-up status (`NEW` -> `CONTACTED` -> `CONFIRMED`) & notes; confirms arrival via **QR Code scan** OR **manual booking code + OTP entry**. Cannot view clinic financials or other clinics.
  4. **`BLOGGER`:** Browses approved `Marketplace` offers, generates referral links & promo codes, inspects **per-link analytics & booking details** (clicks, bookings, status breakdown, conversion rate, weekly/monthly chart — **without patient PII**), tracks `Wallet` (`pending_balance`, `available_balance`, `locked_balance`), and requests partial or full payouts.

---

## Booking Lifecycle, Single-Service Referral Links & Dual Check-in (QR + Manual Code)
1. **Single-Service Direct Referral Link:**
   - A Blogger selects **one specific approved service** from a verified clinic and generates an idempotent link bound to `(blogger_user_id, service_id, clinic_id)` (1 active link per blogger per service).
   - Shareable short URL: `/r/{refCode}` → server validates `refCode` and redirects strictly to the internal offer page `/offers/{serviceId}?ref={refCode}` (**no open redirect**), so anyone who clicks lands directly on that exact service ready to book.
   - **Live Eligibility Checks:** Both link resolution and booking creation verify that the `affiliate_link`, `blogger`, `service` (`APPROVED` + `ACTIVE`), and `clinic` (`ACTIVE` + within `credit_limit` + under `max_daily_bookings`) are all active.
2. **Attribution & Click Integrity:**
   - Click is deduplicated (`IP + User-Agent + affiliate_link_id` per 30 min) and rate-limited.
   - Attribution is stored (**Last-Click Attribution**, default 14 days; manual promo code takes priority). All prices, commissions, and `blogger_id` are resolved **strictly server-side** from `refCode` (client cannot tamper with amounts or attribution).
3. **Fast Patient Booking & Immutable Snapshot:**
   - Patient books on the Website (name + phone + preferred date — **no patient account required**).
   - Backend locks an **immutable snapshot** (`price_snapshot`, `blogger_commission_percent`, `blogger_commission_amount`, `platform_fee_amount`) and generates:
     - `booking_code` (human-readable, e.g., `REF-482910`) + `otp_code` (6 digits) for manual entry
     - `qr_token` (random 32-byte/UUID token containing **zero PII**) rendered as a downloadable **QR Code**
4. **Follow-up & Dual Check-in:**
   - Receptionist follows up by phone/WhatsApp (`NEW` -> `CONTACTED` -> `CONFIRMED`).
   - On arrival, Receptionist confirms via **camera QR scan** OR **manual `booking_code` + `otp_code`** (`POST /api/v1/bookings/check-in`) -> booking becomes `COMPLETED` (with `Pessimistic Lock` + tenant verification + max 5 OTP attempts).

---

## Financial Model & Egyptian Payment Flow (InstaPay & E-Wallets)
- **Dynamic Commission + Admin Floor:** Doctor sets blogger commission % per service; Backend & Frontend reject any value below `platform_settings.min_blogger_commission_percent` (e.g., `10%`). Refira's fee is configured separately via `platform_fee_percent`.
- **Clinic Settlements / Top-ups (every 1–2 days):**
  - Payment methods: **InstaPay (`INSTAPAY`)** and **Egyptian E-Wallets (`E_WALLET`: Vodafone/Orange/Etisalat/WE)**.
  - Each clinic has a `credit_limit` & `current_debt` (and optional `prepaid_balance`). Exceeding `credit_limit` auto-pauses the clinic's offers until settled.
  - Doctor transfers funds and submits a settlement request (method + amount + `transfer_reference` / `receipt_url`) -> Admin verifies and approves.
  - **Escrow Release:** When Admin approves a clinic settlement, the linked bloggers' commissions move from `pending_balance` -> `available_balance` (no blogger payout is unlocked before clinic collection).
- **Blogger Wallet & Withdrawals (weekly / on-demand):**
  - 3 balances per wallet: `pending_balance`, `available_balance`, `locked_balance`.
  - Blogger can request a **partial or full withdrawal** (`>= min_payout_amount`) via **InstaPay** or **E-Wallet**.
  - Requested amount moves immediately to `locked_balance` (prevents double-withdrawal). Admin transfers within **1–2 days** and marks paid (or rejects with reason, unlocking back to `available_balance`).
- **Immutable Ledger:** Every financial event is recorded in `ledger_transactions` (supports `REVERSAL` entries, never hard deletes).

---

## Anti-Bypass (Strikes) & Security Guardrails
- **Anti-Bypass Detection:** Scheduled job monitors abnormal `NO_SHOW` / `CANCELLED` / `EXPIRED` rates per clinic and raises an Admin risk alert (**never auto-strikes without Admin verification**, preventing competitor fake-booking sabotage).
- **Graduated Clinic Strikes (`clinic_violations`):**
  1. Strike 1 (`WARNING`): official warning + Admin can `FORCE_COMPLETED` proven bypassed bookings.
  2. Strike 2 (`RESTRICTED`): reduced `credit_limit` & lower marketplace ranking.
  3. Strike 3 (`SUSPENDED`): automatic clinic suspension, offers hidden from Website, new affiliate links blocked until Admin reinstatement.
- **Endpoint Security, Rate Limiting & Abuse Prevention:**
  - **Default-Deny RBAC:** Every non-public endpoint requires JWT + explicit `@PreAuthorize` permission check; never expose JPA entities (use Java `record` DTOs with strict Bean Validation to prevent mass-assignment).
  - **Per-Endpoint Rate Limiting (Bucket4j — IP & User-scoped):**
    - `POST /api/v1/auth/login` & `/register`: strict IP + email rate limit (e.g., 5/min) + temporary lockout on repeated failed logins + generic error messages (prevents brute-force & email enumeration).
    - `POST /api/v1/bookings/check-in`: strict per-user rate limit (e.g., 10/min) + max 5 failed OTP attempts per booking.
    - `POST /api/v1/public/bookings`: strict IP rate limit (e.g., 5/min, 10/hour) + honeypot + duplicate phone/service cooldown.
    - `GET /api/v1/public/r/{refCode}`: rate-limited + 30-min click deduplication.
    - Authenticated write endpoints (links, payouts, settlements, services): per-user rate limits to prevent flooding/abuse.
  - **Strict IDOR / Tenant Isolation:** `clinic_id` and `user_id` are always resolved from the verified JWT, never trusted from request payloads or path params; verified with dedicated cross-tenant security tests.
  - **Auth Hardening:** Short-lived Access JWT (15m) + `HttpOnly; Secure; SameSite=Lax` Refresh Cookie with token rotation (reuse revokes all user sessions) + instant revocation when a user/receptionist is deactivated + `must_change_password` on first login for Admin-created accounts.
  - **HTTP & Upload Hardening:** Exact CORS origin allowlist (no `*` with credentials), security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `HSTS`, no stack traces in responses), receipt/image uploads validated by MIME + magic bytes (JPG/PNG/WebP, max 5MB, UUID filenames).
  - **Fraud Guards:** Self-referral phone block, duplicate phone/service cooldown, repeat-patient commission policy (configurable in `platform_settings`), Admin re-approval on price/commission edits, **Soft Delete only** (`ACTIVE`/`PAUSED`/`ARCHIVED`).

---

## Responsive & Cross-Browser Requirements (all frontends)
No native mobile app for now. Every frontend must work seamlessly on phones, tablets, and desktops.

**Approach:** Mobile-first Tailwind. Design for 360px first, then scale up (`sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, `2xl` 1536px).
**Supported browsers** (last 2 versions): Chrome, Firefox, Safari (macOS + iOS), Edge, Samsung Internet, Opera.

**Rules:**
- Touch targets >= 44x44px; no hover-only interactions.
- Sticky navbar collapses into a hamburger drawer below `lg`.
- Dashboard tables switch to stacked cards on mobile; sidebar becomes an off-canvas drawer.
- Use `dvh` units with `vh` fallback; inputs use proper types (`tel`, `email`, `number`) with font-size >= 16px (prevents iOS zoom).
- Full RTL support via Tailwind logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`).
- PWA-ready (`manifest.webmanifest` + icons).

---

## Conventions

### Frontend (feature-based)
```
src/
├── app/          router, providers, route guards
├── pages/        route-level screens (thin, compose features)
├── features/     business features: components + hooks + api per feature
├── components/   shared UI (ui/ primitives, layout/, common/, tables/, charts/)
├── services/api/ axios instance + endpoint clients
├── hooks/        shared hooks
├── store/        global state (auth, affiliate ref, etc.)
├── lib/          validators (zod), permissions, constants, utils
├── assets/       images, icons, fonts
└── styles/       tailwind & global css
```
The landing page uses `sections/` instead of `pages/` + `features/` because it is a single page.

### Backend (package-by-feature)
```
com.refira.<app>/
├── <feature>/
│   ├── controller/   REST endpoints only, no business logic
│   ├── service/      business logic & transactions
│   ├── repository/   Spring Data JPA
│   ├── entity/       JPA entities
│   ├── dto/          request/response records (never expose entities)
│   └── mapper/       entity <-> dto
├── config/           CORS, beans, OpenAPI
├── security/         (dashboard) JWT, filters, tenant isolation, RBAC
└── common/           exceptions + global handler, API response wrapper, audit, rate limiting
```

---

## Build Phases
1. **Phase 1 — Landing (LIVE):** Pre-launch lead collection for clinics & bloggers (`landing-frontend` + `landing-backend` + MySQL 8).
2. **Phase 2 — Dashboard (IN PROGRESS / NEXT):** Core MySQL schema (Flyway), unified Auth & extensible RBAC, Admin leads/approvals/settings/strikes, Doctor services/staff/bookings/analytics charts, Receptionist bookings queue + QR/OTP check-in, Blogger marketplace/referral link analytics/wallet & payouts, Clinic InstaPay/E-Wallet settlements.
3. **Phase 3 — Website:** Public marketplace, affiliate click tracking, fast booking flow, QR Code + manual code confirmation page.
4. **Phase 4 — Mobile (Future):** React Native / Expo app consuming the same REST APIs.
