-- =============================================================================
-- Refira Full MySQL 8 Schema (Combined from Flyway V1..V5)
-- Note: In runtime, Spring Boot Flyway automatically executes V1..V5.
-- =============================================================================
CREATE DATABASE IF NOT EXISTS refira CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE refira;

-- -----------------------------------------------------------------------------
-- Migration: V1__create_landing_tables.sql
-- -----------------------------------------------------------------------------
CREATE TABLE landing_leads (
    id                 BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    lead_type          VARCHAR(20)  NOT NULL,
    full_name          VARCHAR(120) NOT NULL,
    entity_name        VARCHAR(150) NULL,
    specialty_or_niche VARCHAR(80)  NULL,
    city               VARCHAR(80)  NULL,
    whatsapp_phone     VARCHAR(11)  NOT NULL,
    platform           VARCHAR(20)  NULL,
    social_url         VARCHAR(300) NULL,
    followers_count    INT          NULL,
    terms_accepted     BOOLEAN      NOT NULL DEFAULT TRUE,
    source_ip          VARCHAR(64)  NULL,
    created_at         TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uk_landing_leads_whatsapp UNIQUE (whatsapp_phone),
    CONSTRAINT ck_landing_leads_type CHECK (lead_type IN ('DOCTOR', 'BLOGGER')),
    CONSTRAINT ck_landing_leads_followers CHECK (followers_count IS NULL OR followers_count >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_landing_leads_type_created ON landing_leads (lead_type, created_at);

CREATE TABLE landing_lead_social_accounts (
    id              BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    lead_id         BIGINT       NOT NULL,
    platform        VARCHAR(20)  NOT NULL,
    profile_url     VARCHAR(300) NOT NULL,
    followers_count INT          NOT NULL DEFAULT 0,

    CONSTRAINT fk_landing_social_lead FOREIGN KEY (lead_id) REFERENCES landing_leads (id) ON DELETE CASCADE,
    CONSTRAINT uk_landing_social_platform UNIQUE (lead_id, platform),
    CONSTRAINT ck_landing_social_platform CHECK (platform IN ('INSTAGRAM', 'TIKTOK', 'YOUTUBE', 'FACEBOOK')),
    CONSTRAINT ck_landing_social_followers CHECK (followers_count >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_landing_social_lead_id ON landing_lead_social_accounts (lead_id);


-- -----------------------------------------------------------------------------
-- Migration: V2__create_core_tables.sql
-- -----------------------------------------------------------------------------
-- ============================================================================
-- Refira Core, Financial, Audit & Anti-Bypass Schema (MySQL 8)
-- Owned exclusively by dashboard-backend (flyway_history_dashboard)
-- ============================================================================

CREATE TABLE platform_settings (
    setting_key   VARCHAR(80)  NOT NULL PRIMARY KEY,
    setting_value VARCHAR(255) NOT NULL,
    description   VARCHAR(255) NULL,
    updated_by    BIGINT       NULL,
    updated_at    TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO platform_settings (setting_key, setting_value, description) VALUES
    ('min_blogger_commission_percent', '10.00', 'Minimum commission % a doctor can set for bloggers on any service'),
    ('platform_fee_percent', '5.00', 'Refira platform fee % charged on completed bookings'),
    ('attribution_window_days', '14', 'Affiliate link cookie attribution window in days'),
    ('max_strikes_before_suspend', '3', 'Number of verified strikes before automatic clinic suspension'),
    ('min_payout_amount', '100.00', 'Minimum EGP amount a blogger can request for withdrawal'),
    ('default_clinic_credit_limit', '5000.00', 'Default unpaid debt credit limit in EGP for new clinics'),
    ('repeat_patient_cooldown_days', '90', 'Days before the same patient phone can earn commission at the same clinic again'),
    ('no_show_alert_threshold_percent', '40', 'Clinic no-show/cancel % that triggers an admin risk alert'),
    ('refira_instapay_account', 'refira@instapay', 'Official Refira InstaPay address for clinic settlements'),
    ('refira_ewallet_number', '01557888572', 'Official Refira E-Wallet number for clinic settlements');

CREATE TABLE users (
    id                    BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email                 VARCHAR(150) NOT NULL,
    password_hash         VARCHAR(255) NOT NULL,
    full_name             VARCHAR(120) NOT NULL,
    whatsapp_phone        VARCHAR(20)  NULL,
    role                  VARCHAR(30)  NOT NULL,
    status                VARCHAR(30)  NOT NULL DEFAULT 'ACTIVE',
    must_change_password  BOOLEAN      NOT NULL DEFAULT FALSE,
    failed_login_attempts INT          NOT NULL DEFAULT 0,
    locked_until          TIMESTAMP(6) NULL,
    source_lead_id        BIGINT       NULL,
    created_at            TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at            TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT ck_users_status CHECK (status IN ('PENDING_APPROVAL', 'ACTIVE', 'SUSPENDED', 'INACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_users_role_status ON users (role, status);

CREATE TABLE refresh_tokens (
    id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id          BIGINT       NOT NULL,
    token_hash       VARCHAR(128) NOT NULL,
    expires_at       TIMESTAMP(6) NOT NULL,
    revoked          BOOLEAN      NOT NULL DEFAULT FALSE,
    replaced_by_hash VARCHAR(128) NULL,
    created_at       TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uk_refresh_token_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_token_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id, revoked);

CREATE TABLE clinics (
    id                    BIGINT         NOT NULL AUTO_INCREMENT PRIMARY KEY,
    owner_user_id         BIGINT         NOT NULL,
    name                  VARCHAR(150)   NOT NULL,
    specialty             VARCHAR(80)    NOT NULL,
    city                  VARCHAR(80)    NOT NULL,
    address               VARCHAR(300)   NULL,
    phone                 VARCHAR(20)    NULL,
    license_number        VARCHAR(100)   NULL,
    verified_at           TIMESTAMP(6)   NULL,
    verified_by_admin_id  BIGINT         NULL,
    credit_limit          DECIMAL(12, 2) NOT NULL DEFAULT 5000.00,
    current_debt          DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    prepaid_balance       DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    strikes_count         INT            NOT NULL DEFAULT 0,
    status                VARCHAR(30)    NOT NULL DEFAULT 'PENDING_APPROVAL',
    is_accepting_bookings BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at            TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at            TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uk_clinics_owner UNIQUE (owner_user_id),
    CONSTRAINT fk_clinics_owner FOREIGN KEY (owner_user_id) REFERENCES users (id),
    CONSTRAINT ck_clinics_status CHECK (status IN ('PENDING_APPROVAL', 'ACTIVE', 'RESTRICTED', 'SUSPENDED', 'ARCHIVED')),
    CONSTRAINT ck_clinics_credit CHECK (credit_limit >= 0 AND current_debt >= 0 AND prepaid_balance >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_clinics_status_city ON clinics (status, city);

CREATE TABLE clinic_staff (
    id         BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    clinic_id  BIGINT       NOT NULL,
    user_id    BIGINT       NOT NULL,
    active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uk_clinic_staff_user UNIQUE (user_id),
    CONSTRAINT fk_clinic_staff_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id),
    CONSTRAINT fk_clinic_staff_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_clinic_staff_clinic ON clinic_staff (clinic_id, active);

CREATE TABLE services (
    id                         BIGINT         NOT NULL AUTO_INCREMENT PRIMARY KEY,
    clinic_id                  BIGINT         NOT NULL,
    title                      VARCHAR(160)   NOT NULL,
    description                VARCHAR(1000)  NULL,
    specialty                  VARCHAR(80)    NOT NULL,
    original_price             DECIMAL(12, 2) NULL,
    offer_price                DECIMAL(12, 2) NOT NULL,
    blogger_commission_percent DECIMAL(5, 2)  NOT NULL,
    max_daily_bookings         INT            NULL,
    approval_status            VARCHAR(30)    NOT NULL DEFAULT 'PENDING_REVIEW',
    status                     VARCHAR(30)    NOT NULL DEFAULT 'ACTIVE',
    rejection_reason           VARCHAR(300)   NULL,
    created_at                 TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at                 TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT fk_services_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id),
    CONSTRAINT ck_services_approval CHECK (approval_status IN ('PENDING_REVIEW', 'APPROVED', 'REJECTED')),
    CONSTRAINT ck_services_status CHECK (status IN ('ACTIVE', 'PAUSED', 'ARCHIVED')),
    CONSTRAINT ck_services_prices CHECK (offer_price > 0 AND blogger_commission_percent > 0 AND blogger_commission_percent <= 80)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_services_clinic_status ON services (clinic_id, status, approval_status);

CREATE TABLE affiliate_links (
    id              BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    blogger_user_id BIGINT       NOT NULL,
    service_id      BIGINT       NOT NULL,
    clinic_id       BIGINT       NOT NULL,
    ref_code        VARCHAR(32)  NOT NULL,
    promo_code      VARCHAR(32)  NULL,
    clicks_count    BIGINT       NOT NULL DEFAULT 0,
    status          VARCHAR(30)  NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uk_affiliate_ref_code UNIQUE (ref_code),
    CONSTRAINT uk_affiliate_promo_code UNIQUE (promo_code),
    CONSTRAINT uk_affiliate_blogger_service UNIQUE (blogger_user_id, service_id),
    CONSTRAINT fk_affiliate_blogger FOREIGN KEY (blogger_user_id) REFERENCES users (id),
    CONSTRAINT fk_affiliate_service FOREIGN KEY (service_id) REFERENCES services (id),
    CONSTRAINT fk_affiliate_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id),
    CONSTRAINT ck_affiliate_status CHECK (status IN ('ACTIVE', 'PAUSED', 'ARCHIVED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_affiliate_blogger ON affiliate_links (blogger_user_id, status);

CREATE TABLE bookings (
    id                                  BIGINT         NOT NULL AUTO_INCREMENT PRIMARY KEY,
    booking_code                        VARCHAR(20)    NOT NULL,
    otp_code                            VARCHAR(10)    NOT NULL,
    qr_token                            VARCHAR(64)    NOT NULL,
    clinic_id                           BIGINT         NOT NULL,
    service_id                          BIGINT         NOT NULL,
    affiliate_link_id                   BIGINT         NULL,
    blogger_user_id                     BIGINT         NULL,
    patient_name                        VARCHAR(120)   NOT NULL,
    patient_phone                       VARCHAR(20)    NOT NULL,
    preferred_date                      DATE           NULL,
    price_snapshot                      DECIMAL(12, 2) NOT NULL,
    blogger_commission_percent_snapshot DECIMAL(5, 2)  NOT NULL DEFAULT 0.00,
    blogger_commission_amount           DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    platform_fee_percent_snapshot       DECIMAL(5, 2)  NOT NULL DEFAULT 0.00,
    platform_fee_amount                 DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    status                              VARCHAR(30)    NOT NULL DEFAULT 'NEW',
    otp_attempts                        INT            NOT NULL DEFAULT 0,
    reception_notes                     VARCHAR(500)   NULL,
    checked_in_by_user_id               BIGINT         NULL,
    checked_in_at                       TIMESTAMP(6)   NULL,
    settled_with_clinic                 BOOLEAN        NOT NULL DEFAULT FALSE,
    created_at                          TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at                          TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uk_bookings_code UNIQUE (booking_code),
    CONSTRAINT uk_bookings_qr_token UNIQUE (qr_token),
    CONSTRAINT fk_bookings_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id),
    CONSTRAINT fk_bookings_service FOREIGN KEY (service_id) REFERENCES services (id),
    CONSTRAINT fk_bookings_link FOREIGN KEY (affiliate_link_id) REFERENCES affiliate_links (id),
    CONSTRAINT fk_bookings_blogger FOREIGN KEY (blogger_user_id) REFERENCES users (id),
    CONSTRAINT ck_bookings_status CHECK (status IN ('NEW', 'CONTACTED', 'CONFIRMED', 'COMPLETED', 'FORCE_COMPLETED', 'NO_SHOW', 'CANCELLED', 'EXPIRED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_bookings_clinic_status_created ON bookings (clinic_id, status, created_at);
CREATE INDEX idx_bookings_blogger_status ON bookings (blogger_user_id, status, created_at);
CREATE INDEX idx_bookings_link_status ON bookings (affiliate_link_id, status);
CREATE INDEX idx_bookings_clinic_settled ON bookings (clinic_id, settled_with_clinic, status);

CREATE TABLE booking_audit_logs (
    id                 BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    booking_id         BIGINT       NOT NULL,
    from_status        VARCHAR(30)  NULL,
    to_status          VARCHAR(30)  NOT NULL,
    changed_by_user_id BIGINT       NULL,
    note               VARCHAR(500) NULL,
    created_at         TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT fk_audit_booking FOREIGN KEY (booking_id) REFERENCES bookings (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_audit_booking ON booking_audit_logs (booking_id, created_at);

CREATE TABLE clinic_violations (
    id                  BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    clinic_id           BIGINT       NOT NULL,
    booking_id          BIGINT       NULL,
    reason              VARCHAR(500) NOT NULL,
    strike_number       INT          NOT NULL,
    action_taken        VARCHAR(30)  NOT NULL,
    created_by_admin_id BIGINT       NOT NULL,
    created_at          TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT fk_violation_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id),
    CONSTRAINT fk_violation_booking FOREIGN KEY (booking_id) REFERENCES bookings (id),
    CONSTRAINT fk_violation_admin FOREIGN KEY (created_by_admin_id) REFERENCES users (id),
    CONSTRAINT ck_violation_action CHECK (action_taken IN ('WARNING', 'RESTRICTED', 'SUSPENDED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_violations_clinic ON clinic_violations (clinic_id, created_at);

CREATE TABLE wallets (
    id                BIGINT         NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id           BIGINT         NOT NULL,
    pending_balance   DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    available_balance DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    locked_balance    DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    total_earned      DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    total_withdrawn   DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    updated_at        TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uk_wallets_user UNIQUE (user_id),
    CONSTRAINT fk_wallets_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT ck_wallets_balances CHECK (
        pending_balance >= 0 AND available_balance >= 0 AND locked_balance >= 0
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ledger_transactions (
    id                 BIGINT         NOT NULL AUTO_INCREMENT PRIMARY KEY,
    tx_type            VARCHAR(40)    NOT NULL,
    clinic_id          BIGINT         NULL,
    wallet_id          BIGINT         NULL,
    booking_id         BIGINT         NULL,
    reference_id       BIGINT         NULL,
    amount             DECIMAL(12, 2) NOT NULL,
    direction          VARCHAR(10)    NOT NULL,
    description        VARCHAR(300)   NOT NULL,
    created_by_user_id BIGINT         NULL,
    created_at         TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT ck_ledger_direction CHECK (direction IN ('CREDIT', 'DEBIT')),
    CONSTRAINT ck_ledger_amount CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_ledger_clinic ON ledger_transactions (clinic_id, created_at);
CREATE INDEX idx_ledger_wallet ON ledger_transactions (wallet_id, created_at);

CREATE TABLE clinic_settlements (
    id                   BIGINT         NOT NULL AUTO_INCREMENT PRIMARY KEY,
    clinic_id            BIGINT         NOT NULL,
    amount               DECIMAL(12, 2) NOT NULL,
    settlement_type      VARCHAR(30)    NOT NULL DEFAULT 'DEBT_PAYMENT',
    payment_method       VARCHAR(20)    NOT NULL,
    transfer_reference   VARCHAR(120)   NOT NULL,
    receipt_url          VARCHAR(400)   NULL,
    status               VARCHAR(20)    NOT NULL DEFAULT 'PENDING',
    admin_note           VARCHAR(300)   NULL,
    submitted_by_user_id BIGINT         NOT NULL,
    reviewed_by_admin_id BIGINT         NULL,
    reviewed_at          TIMESTAMP(6)   NULL,
    created_at           TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT fk_settlement_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id),
    CONSTRAINT ck_settlement_type CHECK (settlement_type IN ('DEBT_PAYMENT', 'PREPAID_TOPUP')),
    CONSTRAINT ck_settlement_method CHECK (payment_method IN ('INSTAPAY', 'E_WALLET')),
    CONSTRAINT ck_settlement_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    CONSTRAINT ck_settlement_amount CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_settlements_clinic_status ON clinic_settlements (clinic_id, status, created_at);

CREATE TABLE payout_requests (
    id                   BIGINT         NOT NULL AUTO_INCREMENT PRIMARY KEY,
    wallet_id            BIGINT         NOT NULL,
    blogger_user_id      BIGINT         NOT NULL,
    amount               DECIMAL(12, 2) NOT NULL,
    payment_method       VARCHAR(20)    NOT NULL,
    destination_account  VARCHAR(150)   NOT NULL,
    status               VARCHAR(20)    NOT NULL DEFAULT 'PENDING',
    transfer_reference   VARCHAR(120)   NULL,
    admin_note           VARCHAR(300)   NULL,
    reviewed_by_admin_id BIGINT         NULL,
    reviewed_at          TIMESTAMP(6)   NULL,
    created_at           TIMESTAMP(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT fk_payout_wallet FOREIGN KEY (wallet_id) REFERENCES wallets (id),
    CONSTRAINT fk_payout_blogger FOREIGN KEY (blogger_user_id) REFERENCES users (id),
    CONSTRAINT ck_payout_method CHECK (payment_method IN ('INSTAPAY', 'E_WALLET')),
    CONSTRAINT ck_payout_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    CONSTRAINT ck_payout_amount CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_payouts_blogger_status ON payout_requests (blogger_user_id, status, created_at);


-- -----------------------------------------------------------------------------
-- Migration: V3__clinic_profile_media_and_phones.sql
-- -----------------------------------------------------------------------------
-- Add clinic location link, clinic photo URL, and additional phone numbers
ALTER TABLE clinics ADD COLUMN location_url VARCHAR(500) NULL;
ALTER TABLE clinics ADD COLUMN image_url VARCHAR(400) NULL;
ALTER TABLE clinics ADD COLUMN additional_phones VARCHAR(300) NULL;


-- -----------------------------------------------------------------------------
-- Migration: V4__settlement_and_payout_transfer_details.sql
-- -----------------------------------------------------------------------------
-- Add doctor sender account on clinic settlements and admin receipt screenshot on blogger payouts
ALTER TABLE clinic_settlements ADD COLUMN sender_account VARCHAR(150) NULL;
ALTER TABLE payout_requests ADD COLUMN receipt_url VARCHAR(400) NULL;


-- -----------------------------------------------------------------------------
-- Migration: V5__service_slots_wait_time_and_doctors.sql
-- -----------------------------------------------------------------------------
-- Add waiting time (minutes), available booking slots (JSON), and performing doctors (JSON) per service
ALTER TABLE services ADD COLUMN waiting_time_minutes INT NULL;
ALTER TABLE services ADD COLUMN available_slots VARCHAR(2000) NULL;
ALTER TABLE services ADD COLUMN performing_doctors VARCHAR(1000) NULL;


