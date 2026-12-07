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
- **Backend:** Java 21, Spring Boot 3.4.5 (Single Unified Backend in `backend/` on port `:8081`), Spring Data JPA, **MySQL 8**, Flyway (`V1`–`V5`), Spring Security + JWT (Access + `HttpOnly` Refresh Cookie with rotation), Role + Permission RBAC, Bucket4j Rate Limiting (Swagger/OpenAPI removed by design)
- **Dashboard extras:** TanStack Table, Recharts, QR Scanner (`html5-qrcode`)
- **Website extras:** QR Code generator (`qrcode.react` downloadable PNG + copyable booking code/OTP), 14-day Last-Click Affiliate Attribution

---

## Repository Layout
Each part of Refira has its own clean, dedicated top-level folder:
```
Refira/
├── backend/                SINGLE Unified Spring Boot API (:8081, MySQL 8, Flyway V1–V5, NO Swagger)
│   ├── src/main/java/com/refira/
│   │   ├── landing/        Pre-launch leads API (/api/v1/public/leads)
│   │   ├── dashboard/      Auth, RBAC, Admin, Doctor, Receptionist, Blogger, Finance, Uploads
│   │   └── website/        Public offers, clinic profiles, /r/{refCode}, public bookings
│   ├── Dockerfile          Railway production container (Java 21)
│   └── pom.xml             Artifact: com.refira:refira-backend
│
├── database/               Dedicated MySQL 8 Database folder
│   ├── migrations/         Ordered Flyway SQL migrations (V1–V5)
│   ├── schema/             full_schema_mysql8.sql (ready for MySQL Workbench)
│   ├── scripts/            start-local-mysql.ps1, reset-local-db.sql, sync-migrations.ps1
│   └── README.md           Full 17-table reference & MySQL Workbench setup
│
├── landing/                Phase 1 — Pre-launch Landing Page (React/Vite :5173)
├── website/                Phase 3 — Public Marketplace & Patient Booking (React/Vite :5174)
├── dashboard/              Phase 2 — Multi-Role Portal: Admin/Doctor/Reception/Blogger (React/Vite :5175)
├── mobile/                 Phase 4 (Future) — React Native / Expo app
├── brand/                  Logo files & brand guidelines
├── docs/                   Deployment guide (DEPLOY.md), API contracts, architecture
├── infra/                  Nginx configs & deploy scripts
└── README.md
```

---

## Database Ownership (MySQL 8 — Single Schema `refira`)
One unified backend (`backend/`) owns the entire MySQL 8 schema **`refira`** using the default Flyway history table (`flyway_schema_history`) — preserving Railway's existing `V1` checksum with zero downtime. All SQL migrations, combined schema, and local MySQL Workbench helper scripts live in [`database/`](database/README.md):
- **`V1__create_landing_tables.sql`:** `landing_leads`, `landing_lead_social_accounts`
- **`V2__create_core_tables.sql`:** `platform_settings`, `users`, `refresh_tokens`, `clinics`, `clinic_staff`, `services`, `affiliate_links`, `bookings`, `booking_audit_logs`, `clinic_violations`, `wallets`, `ledger_transactions`, `clinic_settlements`, `payout_requests`
- **`V3__clinic_profile_media_and_phones.sql`:** clinic `location_url`, `image_url`, `additional_phones`
- **`V4__settlement_and_payout_transfer_details.sql`:** `clinic_settlements.sender_account`, `payout_requests.receipt_url`
- **`V5__service_slots_wait_time_and_doctors.sql`:** `services.waiting_time_minutes`, `available_slots`, `performing_doctors`

---

## Authentication, Registration & Extensible Roles (RBAC)
- **Login:** Single unified `/login` screen using **Email + Password** (`POST /api/v1/auth/login`). The backend resolves the user's role/permissions from the database and the frontend auto-redirects to the matching workspace.
- **Registration:**
  - **Doctor & Blogger:** Can either be converted/approved by Admin from `landing_leads` (with a temporary password and `must_change_password = true`) **or** self-register via `/register` (2 tabs: Doctor/Clinic | Blogger) into `PENDING_APPROVAL` status until verified by Admin.
  - **Receptionist:** Never self-registers; created directly by the **Doctor** inside `doctor/staff` and automatically bound to the doctor's `clinic_id`.
  - **Admin / Internal Staff:** Seeded or created by `SUPER_ADMIN` only.
- **Extensible RBAC:** Built with Role + granular Permissions (`@PreAuthorize`) so adding future roles (e.g., `FINANCE_ADMIN`, `SUPPORT_AGENT`, `CLINIC_MANAGER`) requires zero architectural refactoring.
- **Current 4 Core Roles (+ Built-in `FINANCE_ADMIN` & `SUPPORT_AGENT`):**
  1. **`SUPER_ADMIN`:** Reviews Landing leads & approves/converts accounts, approves clinics (with `license_number` verification & credit limit control) & service price/commission changes, creates internal staff (`FINANCE_ADMIN`/`SUPPORT_AGENT`), manages **Platform Profit & Cashflow Dashboard** (money in vs. money out, net cashflow, date range & custom date filters, daily chart), configures **Commission Split** (`platform_fee_percent` + `min_blogger_commission_percent` with live split simulator), reviews **Anti-Bypass Risk Alerts**, clinic strikes (with optional `FORCE_COMPLETED` booking), **Bookings & Audit Logs**, and inspects detailed clinic settlements & blogger payouts with inline **JWT-protected receipt screenshot previews**.
  2. **`DOCTOR` (Clinic Owner):** Manages full **Clinic Profile** (Google Maps `location_url`, **required** clinic photo upload, multiple phone numbers, pause/resume bookings), creates/edits/pauses `services` (price, `max_daily_bookings`, **blogger commission % >= Admin's minimum floor**, **booking slots**, **expected waiting time**, and **performing doctors**), manages `clinic_staff` (Receptionists), views **all Receptionist bookings/call notes**, tracks **KPIs (including Confirmed Appointments after WhatsApp/Phone)**, **Clinic Cashflow Summary** (Money In / Commissions / Paid Settlements / Net Profit), and Recharts trend graph, and submits InstaPay/E-Wallet settlements with **sender account + required receipt screenshot**.
  3. **`RECEPTIONIST`:** Mobile-friendly `Bookings Queue` for their clinic only; prominent **"Amount to Collect from Patient"** badge on every booking card and inside the Check-in modal; quick call (`tel:`) & normalized WhatsApp follow-up buttons; updates follow-up status (`NEW` -> `CONTACTED` -> `CONFIRMED` / `NO_SHOW` / `CANCELLED`) & notes; confirms arrival via **QR Code scan** OR **manual booking code + OTP entry**. Cannot view clinic financials or other clinics.
  4. **`BLOGGER`:** Browses approved `Marketplace` offers (showing waiting time, available slots, and performing doctors), opens full **Clinic Profile Modal** (photo, verified badge, address, map link, phone numbers, approved services), generates referral links & copyable promo codes, inspects **per-link analytics & weekly/monthly Recharts graph** (**without patient PII**), tracks **Wallet Cashflow** (`totalEarned`, `totalWithdrawn`, `pending_balance`, `available_balance`, `locked_balance`) + **In/Out Ledger filters**, and requests partial or full payouts.
- **Full AR / EN Localization:** All statuses, roles, specialties, payment methods, settings titles/descriptions, and currency (`ج.م` / `EGP`) switch cleanly between Arabic (RTL) and English (LTR).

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

## Local Run (Unified Backend on MySQL 8 + All Frontends)
1. Start local **MySQL 8** on port `3306` (either via Windows Service or the helper script in `database/scripts/`):
```powershell
.\database\scripts\start-local-mysql.ps1
```
   - Open in **MySQL Workbench**: `127.0.0.1:3306` | user `root` | password `123456` | schema `refira` (auto-created).
2. Start the **single unified backend** on port `8081` (auto-runs Flyway `V1`–`V5` and seeds demo accounts when `DEMO_SEED_ENABLED=true`):
```powershell
cd backend
mvn spring-boot:run
```
3. Start any or all of the 3 frontends (all Vite dev proxies point to `http://localhost:8081`):
```powershell
# Landing (:5173)
cd landing; npm install; npm run dev

# Public Marketplace Website (:5174)
cd website; npm install; npm run dev

# Multi-Role Dashboard (:5175)
cd dashboard; npm install; npm run dev
```
- **Landing:** `http://localhost:5173` | **Website:** `http://localhost:5174` | **Dashboard:** `http://localhost:5175/login` | **Health:** `http://localhost:8081/actuator/health`
- **Seeded Demo Accounts (when `DEMO_SEED_ENABLED=true`):**
  - `SUPER_ADMIN`: `admin@refira.com` / `Admin@123456`
  - `DOCTOR`: `doctor@refira.com` / `Doctor@123456`
  - `RECEPTIONIST`: `reception@refira.com` / `Reception@123456`
  - `BLOGGER`: `blogger@refira.com` / `Blogger@123456`
  - Sample Check-in Codes: `REF-100003` (OTP `333333`) & `REF-100001` (OTP `111111`).

---

## Build Phases
1. **Phase 1 — Landing (LIVE):** Pre-launch lead collection for clinics & bloggers (`landing/` + unified `backend/` + MySQL 8 in `database/`).
2. **Phase 2 — Dashboard (IMPLEMENTED):** Unified MySQL 8 schema (`V1`–`V5` Flyway), Auth & extensible RBAC, Admin profit/cashflow dashboard, commission split calculator, leads/approvals/settings/anti-bypass risk alerts/strikes/audit logs, Doctor profile (photo/location/phones), services (slots/wait time/performing doctors), confirmed appointments, cashflow & charts, Receptionist bookings queue (collection amount + QR/OTP check-in), Blogger marketplace + clinic profile modal + link analytics + wallet cashflow & ledger, and Clinic InstaPay/E-Wallet settlements with receipt screenshot proof (`dashboard/`).
3. **Phase 3 — Website (IMPLEMENTED):** Public marketplace (`website/`), offers search & filters, offer details with slot picker, waiting time & performing doctors, public clinic profile, `/r/:refCode` 14-day Last-Click attribution, fast patient booking, and downloadable QR Code + manual booking code/OTP confirmation page.
4. **Phase 4 — Mobile (Future):** React Native / Expo app (`mobile/`) consuming the same unified REST APIs.
