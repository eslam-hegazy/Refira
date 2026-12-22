# Refira (ريفيرا)

Performance-based affiliate platform (CPA) connecting medical & aesthetic clinics with bloggers/content creators.
Clinics pay a commission **only for confirmed, completed patient visits**.

---

## Brand & Official Contact
| Item | Value |
|---|---|
| Primary Color | Deep Teal `#0F4C5C` |
| Accent (CTAs) | Gold `#F59E0B` |
| Backgrounds | `#FFFFFF`, `#F8FAFC` |
| Font | Cairo / IBM Plex Sans Arabic |
| Direction | RTL, Arabic-first (Full AR + EN supported) |
| Official Business Email | **Refira Business** — `businessrefira@gmail.com` |
| Support WhatsApp | `01557888572` |

---

## Tech Stack
- **Single Unified Frontend (`dashboard/`):** React 19 (Vite 6) + Tailwind CSS v4 + TypeScript, React Router v7, Framer Motion, React Hook Form + Zod, Axios (with 60s client-side GET cache & auto-invalidation on writes), Recharts, QR Scanner (`html5-qrcode`) & QR Generator (`qrcode.react`).
  - Serves **all three experiences on one domain**:
    1. **Landing Page** (`/`) with direct Entry CTAs and **Refira Business** Contact/Support Ticket form.
    2. **Patient Website & Booking Marketplace** (`/explore`, `/offers`, `/offers/:offerToken`, `/clinics/:clinicToken`, `/clinics/:clinicToken/doctors/:doctorKey`, `/r/:refCode`, `/booking-success`, `/my-bookings`).
    3. **Multi-Role Dashboard** (`/login`, `/register`, `/admin/*`, `/doctor/*`, `/blogger/*`, `/receptionist/*`).
- **Single Unified Backend (`backend/`):** Java 21, Spring Boot 3.4.5, Spring Data JPA + JdbcTemplate SQL Aggregates, **PostgreSQL 16/18**, Flyway (`V1`–`V21`), Spring Security + JWT (Access + `HttpOnly` Refresh Cookie with rotation), Role + Permission RBAC, Bucket4j Rate Limiting, Spring Bounded TTL Cache, and Dual-Layer Image Compression (Client WebP + Server JPEG fallback).
- **Production Hosting (Zero-Cost Starter Stack):**
  - **Database:** **Neon.tech** (PostgreSQL 16/17) — *also includes `application-gcp.yml` for Google Cloud Run + Cloud SQL.*
  - **Backend:** **Render.com** (Docker `backend/Dockerfile`, Java 21 Alpine JRE).
  - **Frontend:** **Vercel** (`dashboard/` unified build with `SAMEORIGIN` headers for inline PDF viewing).

---

## Repository Layout
```
Refira/
├── backend/                SINGLE Unified Spring Boot API (:8081, PostgreSQL, Flyway V1–V21)
│   ├── src/main/java/com/refira/
│   │   ├── landing/        Public leads & contact API
│   │   ├── dashboard/      Auth, RBAC, Admin, Doctor, Receptionist, Blogger, Finance, Uploads, Telegram Bot, AI CV Parser
│   │   ├── website/        Public offers, clinic profiles, doctor digital CVs, /r/{refCode}, public bookings, My Bookings
│   │   └── superadmin/     Isolated Super Admin AI Social Agent module
│   ├── Dockerfile          Production container (Java 21 Alpine, container-aware RAM)
│   └── pom.xml             Artifact: com.refira:refira-backend (PostgreSQL + Flyway)
│
├── dashboard/              SINGLE Unified Frontend (Landing + Patient Website + Multi-Role Dashboard, :5175)
│   └── src/features/
│       ├── landing/        Landing page (/), Refira Business Contact Ticket section
│       ├── website/        Patient Marketplace (/explore, /offers, /clinics, /my-bookings, /r/:refCode)
│       ├── auth/           Unified /login and /register (?role=DOCTOR|BLOGGER)
│       ├── admin/          Overview, Approvals, Clinics & Strikes, Bookings, Finance, Settings, Medicines (Future Plan), AI Social Agent
│       ├── doctor/         Overview, Simplified Quick-Publish Services, Clinic Profile & Verified Doctor Roster (CV + ID), Staff, Billing
│       ├── blogger/        Overview, Marketplace, Clinic & Service Referral Links, Wallet & Saved Accounts, Partner Referrals
│       └── receptionist/   Per-Doctor & Clinic Bookings Queue, QR + Manual OTP Check-in
│
├── database/migrations/    Synced PostgreSQL Flyway SQL migrations (V1–V21)
├── landing/                Legacy standalone landing workspace (merged into dashboard/)
├── website/                Legacy standalone website workspace (merged into dashboard/)
├── brand/                  Logo files & brand guidelines
├── docs/                   Deployment & architecture docs
└── README.md
```

---

## Database Schema & PostgreSQL Migrations (`V1`–`V21`)
All schema changes are managed automatically by Flyway (`backend/src/main/resources/db/migration/`):
- **`V1`–`V5`:** Landing leads, core RBAC/clinic/service/affiliate/booking/ledger/settlement/payout tables, clinic media/location, transfer details, booking slots & performing doctors.
- **`V6`–`V10`:** Persistent `uploaded_files` table (survives ephemeral container redeploys), featured offers, clinic verification documents, password reset/temp password flows, Super Admin AI Social Agent tables.
- **`V11`–`V15`:** Partner referral tiers & blogger commission tiers, clinic-wide referral links (`service_id` nullable), clinic before/after portfolio posts, owner & doctor National ID cards (front & back), soft-delete (`deleted_at`) & email release.
- **`V16`–`V20`:** Specialty & clinic profile enhancements, Saved Wallets (`InstaPay` / `Vodafone Cash`), Doctor CV parsing metadata & digital profile fields, per-doctor booking assignment, and Free Telegram Bot notifications (`@RefiraNotifyBot`).
- **`V21`:** PostgreSQL composite performance indexes (`bookings`, `clinic_settlements`, `payout_requests`, `services`, `clinics`, `users`) paired with SQL aggregate queries (eliminating full-table scans) and 60s multi-layer caching.

---

## Key Features Implemented

### 1. Unified Navigation & Branding
- Single domain serves Landing (`/`), Patient Website (`/explore`), and Multi-Role Dashboard (`/login`, `/admin`, `/doctor`, `/blogger`, `/receptionist`).
- Prominent **"ابدأ الآن / دخول"** and **"تصفح العيادات والعروض"** buttons in Landing Navbar & Hero, plus a 1-click **"تصفح موقع المرضى والعروض"** shortcut inside the Dashboard sidebar.
- Early-access/waitlist copy removed; replaced with a **Refira Business** (`businessrefira@gmail.com`) Contact & Support Ticket section.

### 2. Super Admin Dashboard
- **Real-Time Overview & Finance Analytics:** Single-query overview KPIs and SQL-aggregated finance charts (money in vs. money out, platform profit, receivables, payables) with 60s caching.
- **Inline Document & PDF Reviewer:** View Doctor verification PDFs, National ID cards (front & back), and payment receipts directly inline or in a fullscreen in-app preview modal without forced downloads.
- **Full Partner Control:** Approve/suspend accounts, edit doctor emails, issue temporary passwords, soft-delete/archive clinics (releasing emails for re-registration), and export PostgreSQL backups (`restore-postgres.sql`).
- **Medicines & Products Store (Future Plan):** Dedicated `/admin/medicines` roadmap tab (`قريباً`) showcasing Phase 2 expansion.

### 3. Doctor & Clinic Experience
- **Simplified Quick-Publish Services Modal:** Publish a service in 20 seconds (Title, Specialty, Offer/Original Price with auto-discount %, quick Blogger Commission presets `12%/15%/20%/25%` with live Clinic Net calculator, and 1-click doctor pills), with optional collapsible drawer for Booking Slots, Before/After Portfolio, Description, Wait Time, and Featured toggle.
- **Verified Clinic Doctor Roster & AI CV Parser:** Add doctors manually or by uploading a PDF CV (parsed via Gemini AI) with front/back National ID verification; generates a public interactive **Doctor Digital CV Profile** with portfolio & services slider.
- **Per-Doctor Booking Queue & Telegram Alerts:** Assign bookings to specific doctors, filter bookings per doctor, and receive instant free notifications via `@RefiraNotifyBot`.
- **Saved Wallets & Billing:** Save InstaPay / Vodafone Cash accounts for fast settlement submissions.

### 4. Blogger / Creator Experience
- **Whole-Clinic & Single-Service Links:** Generate one permanent link per service OR a clinic-wide referral link (earning commission on whichever service the patient books) with 1-click social sharing.
- **Partner Referral Program & Instant Withdrawals:** Multi-tier partner referral commissions (`1.5%` on referred bloggers, `0.5%` on referred clinics) and anytime withdrawals with saved InstaPay/Vodafone Cash wallets.

### 5. Patient Website & Performance
- **Specialty-First Clinic & Offer Browsing:** Filter by specialty/city, inspect Before/After case stories, view Doctor Digital CVs, book without creating an account, receive downloadable QR Code + OTP, and track all past/upcoming appointments anytime via **"حجوزاتي" (`/my-bookings`)** using phone number.
- **Dual-Layer Image Compression:** Client-side adaptive WebP compression (`<= 960px`, ~20–50 KB per photo) + server-side Java `ImageIO` JPEG safety-net compressor so PostgreSQL storage stays ultra-compact.

---

## Local Development
1. **PostgreSQL:** Create database `refira` (local dev default `jdbc:postgresql://localhost:5432/refira`, or pass `DATABASE_URL`).
2. **Backend (`:8081`):**
   ```powershell
   cd backend
   $env:DATABASE_URL="jdbc:postgresql://localhost:5432/refira"
   $env:DATABASE_USERNAME="postgres"
   $env:DATABASE_PASSWORD="your_password"
   $env:DEMO_SEED_ENABLED="false"
   .\mvnw.cmd spring-boot:run
   ```
3. **Unified Frontend (`:5175`):**
   ```powershell
   cd dashboard
   npm install
   npm run dev
   ```
   - Landing: `http://localhost:5175/`
   - Patient Website: `http://localhost:5175/explore`
   - Login / Dashboard: `http://localhost:5175/login` (Default local Super Admin: `admin@refira.com` / `Admin@123456`)
