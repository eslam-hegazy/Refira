-- Partner-to-Partner Referrals (1%-2% on completed visits of invited partners),
-- Enhanced Blogger Onboarding (social accounts, followers, expected monthly bookings),
-- Enhanced Doctor Onboarding (verification document + multi-doctor clinic roster),
-- and Admin-configurable Support WhatsApp number (+201557888572).

ALTER TABLE users ADD COLUMN invite_code VARCHAR(32) NULL;
ALTER TABLE users ADD COLUMN referred_by_user_id BIGINT NULL;
ALTER TABLE users ADD COLUMN social_accounts TEXT NULL;
ALTER TABLE users ADD COLUMN total_followers INT NULL;
ALTER TABLE users ADD COLUMN expected_monthly_bookings VARCHAR(40) NULL;
ALTER TABLE users ADD COLUMN content_bio TEXT NULL;

CREATE UNIQUE INDEX uk_users_invite_code ON users (invite_code);
CREATE INDEX idx_users_referred_by ON users (referred_by_user_id);

ALTER TABLE clinics ADD COLUMN verification_doc_url VARCHAR(500) NULL;
ALTER TABLE clinics ADD COLUMN is_multi_doctor BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE clinics ADD COLUMN clinic_doctors_json TEXT NULL;

ALTER TABLE bookings ADD COLUMN partner_referrer_user_id BIGINT NULL;
ALTER TABLE bookings ADD COLUMN partner_referral_percent_snapshot DECIMAL(5,2) NOT NULL DEFAULT 0.00;
ALTER TABLE bookings ADD COLUMN partner_referral_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00;

CREATE INDEX idx_bookings_partner_referrer ON bookings (partner_referrer_user_id);

INSERT INTO platform_settings (setting_key, setting_value, description)
VALUES
    ('partner_referral_percent', '1.50', 'Commission % earned by Doctors/Bloggers on completed visits of partners they invited (added as a separate clinic commission)'),
    ('support_whatsapp_phone', '+201557888572', 'Official Refira WhatsApp & phone support number shown on registration, settlements, payouts, and services');
