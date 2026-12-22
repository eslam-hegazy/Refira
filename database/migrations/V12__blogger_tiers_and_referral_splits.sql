-- V12: 3-Level Invisible Blogger Commission Tiers + Multi-Recipient Referral Splits + 0.5% Doctor Referral
-- 1) Add commission_tier (1 = Founding/Direct full rate, 2 = -1.5% silent step, 3 = -3.0% silent step) to users
ALTER TABLE users
    ADD COLUMN commission_tier INT NOT NULL DEFAULT 1;

CREATE INDEX idx_users_role_tier ON users (role, commission_tier);

-- 2) Normalized per-recipient referral payouts for each completed booking
--    Supports up to 2 blogger upline levels (L1 + L2) PLUS doctor/clinic referral (0.5%) on the same booking.
CREATE TABLE booking_referral_commissions (
    id BIGSERIAL PRIMARY KEY,
    booking_id BIGINT NOT NULL,
    recipient_user_id BIGINT NOT NULL,
    source_user_id BIGINT NULL,
    referral_type VARCHAR(30) NOT NULL,
    tier_level INT NOT NULL DEFAULT 1,
    percent_snapshot DECIMAL(5,2) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    settled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_brc_booking FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_brc_booking ON booking_referral_commissions (booking_id);
CREATE INDEX IF NOT EXISTS idx_brc_recipient ON booking_referral_commissions (recipient_user_id);
CREATE INDEX IF NOT EXISTS idx_brc_source ON booking_referral_commissions (source_user_id);

-- 3) Configurable Blogger Tier & Doctor Referral settings in platform_settings
INSERT INTO platform_settings (setting_key, setting_value, description)
VALUES
    ('blogger_tier1_max_seats', '20', 'Maximum number of direct Level-1 founding bloggers receiving full advertised commission'),
    ('blogger_tier_step_percent', '1.50', 'Silent commission step (%) between blogger tiers (L1 -> L2 -> L3) credited to upline inviters'),
    ('doctor_referral_percent', '0.50', 'Doctor/Clinic referral commission (%) funded from Refira platform fee')
ON CONFLICT DO NOTHING;
