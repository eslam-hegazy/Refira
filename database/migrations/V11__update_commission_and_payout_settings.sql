-- Update default commissions (4% platform fee, 12% min blogger commission),
-- remove minimum payout barrier by default (0 = withdraw anytime),
-- and add Admin-configurable payout cooldown days (0 = no wait).

UPDATE platform_settings SET setting_value = '4.00' WHERE setting_key = 'platform_fee_percent';
UPDATE platform_settings SET setting_value = '12.00' WHERE setting_key = 'min_blogger_commission_percent';
UPDATE platform_settings
SET setting_value = '0.00',
    description = 'Minimum EGP amount required to request a withdrawal (0 = withdraw any amount anytime)'
WHERE setting_key = 'min_payout_amount';

INSERT INTO platform_settings (setting_key, setting_value, description)
VALUES ('payout_cooldown_days', '0', 'Minimum days between withdrawal requests per partner (0 = withdraw anytime with no wait)');
