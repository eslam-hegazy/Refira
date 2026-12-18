-- V19: Track pro-rata partial clinic settlement progress on bookings & settlement split breakdown
ALTER TABLE bookings
    ADD COLUMN settled_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00;

ALTER TABLE bookings
    ADD COLUMN blogger_released_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00;

-- Backfill already-settled completed bookings so cumulative math stays exact
UPDATE bookings
SET settled_amount = blogger_commission_amount + platform_fee_amount + COALESCE(partner_referral_amount, 0.00),
    blogger_released_amount = blogger_commission_amount
WHERE settled_with_clinic = TRUE;

-- Store exact split breakdown on each approved clinic settlement for transparent Doctor & Admin dashboards
ALTER TABLE clinic_settlements
    ADD COLUMN blogger_released_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00;

ALTER TABLE clinic_settlements
    ADD COLUMN platform_share_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00;
