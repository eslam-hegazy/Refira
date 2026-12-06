# Refira Database Architecture (MySQL 8)

All Refira services share one MySQL 8 database schema named **`refira`**, organized by clear module prefixes so Landing, Website, and Dashboard tables stay clean and easy to navigate in MySQL Workbench.

## Module Table Map (`refira` schema)

### 01. Landing Module (Active)
- `landing_leads` — Pre-launch Doctor/Clinic & Blogger registrations
- `landing_lead_social_accounts` — Multi-platform social profiles per Blogger lead

### 02. Website & Core Marketplace (Planned)
- `users` — Platform accounts (Super Admin, Doctor Owner, Receptionist, Blogger)
- `clinics` — Verified clinics, credit limits, and profiles
- `clinic_staff` — Receptionist-to-clinic tenant mapping
- `services` — Medical & aesthetic offers (prices, commissions, status)
- `affiliate_links` — Blogger referral links, promo codes, click counts
- `bookings` — Customer bookings with immutable price/commission snapshots & OTP status

### 03. Dashboard Financial Ledger & Audit (Planned)
- `wallets` — Pending, available, and clinic debt balances (pessimistic locked)
- `ledger_transactions` — Immutable financial ledger (commissions, escrow, payouts, settlements)
- `booking_audit_logs` — Immutable status change history per booking
