# Refira Database (MySQL 8)

Single shared **MySQL 8** database schema named **`refira`** powering the entire Refira platform (Landing, Multi-Role Dashboard, and Public Marketplace Website).

---

## Folder Contents
```
database/
├── migrations/                    # Ordered Flyway SQL migrations (V1–V5)
│   ├── V1__create_landing_tables.sql
│   ├── V2__create_core_tables.sql
│   ├── V3__clinic_profile_media_and_phones.sql
│   ├── V4__settlement_and_payout_transfer_details.sql
│   └── V5__service_slots_wait_time_and_doctors.sql
├── schema/
│   └── full_schema_mysql8.sql     # Combined full schema for quick inspection in MySQL Workbench
├── scripts/
│   ├── start-local-mysql.ps1      # Starts local MySQL 8.0.46 Server on port 3306
│   ├── reset-local-db.sql         # Drops & recreates local `refira` schema (DEV ONLY)
│   └── sync-migrations.ps1        # Syncs database/migrations -> backend/src/main/resources/db/migration
└── README.md
```

> **Important (Railway Zero-Downtime Rule):** Never modify `V1__create_landing_tables.sql` (or any already-applied migration). Always add a new `V6__...sql`, then run `.\database\scripts\sync-migrations.ps1` so the backend Docker build includes it.

---

## MySQL Workbench Connection (Local)
| Setting | Value |
|---|---|
| **Hostname** | `127.0.0.1` |
| **Port** | `3306` |
| **Username** | `root` |
| **Password** | `123456` |
| **Default Schema** | `refira` |

---

## Tables Overview (17 Tables)

### 1. Landing Module (`V1`)
- `landing_leads` — Pre-launch Doctor/Clinic & Blogger sign-ups
- `landing_lead_social_accounts` — Multi-platform social profiles per Blogger lead

### 2. Auth, Config & RBAC (`V2`)
- `platform_settings` — Global settings (`platform_fee_percent`, `min_blogger_commission_percent`, `min_payout_amount`, `attribution_window_days`, `repeat_patient_policy`)
- `users` — All accounts (`SUPER_ADMIN`, `FINANCE_ADMIN`, `SUPPORT_AGENT`, `DOCTOR`, `RECEPTIONIST`, `BLOGGER`)
- `refresh_tokens` — Rotated `HttpOnly` refresh token hashes

### 3. Clinics, Staff, Services & Affiliate (`V2`, `V3`, `V5`)
- `clinics` — Verified clinics, `license_number`, `credit_limit`, `current_debt`, `location_url`, `image_url`, `additional_phones`
- `clinic_staff` — Receptionist-to-clinic binding
- `services` — Offers with prices, `blogger_commission_percent`, `max_daily_bookings`, `waiting_time_minutes`, `available_slots`, `performing_doctors`
- `affiliate_links` — Single-service Blogger referral links (`ref_code`, `promo_code`, `clicks_count`)

### 4. Bookings, Audit & Anti-Bypass (`V2`)
- `bookings` — Patient bookings with immutable price/commission snapshots, `booking_code`, `otp_code`, `qr_token`, check-in metadata
- `booking_audit_logs` — Immutable status transition audit trail
- `clinic_violations` — Graduated strikes (`WARNING` / `RESTRICTED` / `SUSPENDED`)

### 5. Financials & Escrow (`V2`, `V4`)
- `wallets` — Blogger `pending_balance`, `available_balance`, `locked_balance`
- `ledger_transactions` — Immutable double-entry financial ledger
- `clinic_settlements` — Doctor InstaPay/E-Wallet transfers (`sender_account`, `transfer_reference`, `receipt_url`)
- `payout_requests` — Blogger withdrawal requests (`method`, `destination_account`, `receipt_url`)

### 6. Schema Versioning
- `flyway_schema_history` — Managed automatically by Spring Boot Flyway
