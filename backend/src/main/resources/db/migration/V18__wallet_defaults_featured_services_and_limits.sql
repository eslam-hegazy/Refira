-- V18: Wallet saved default payout account, Featured services flag, and Admin-configurable limits
ALTER TABLE wallets ADD COLUMN default_payment_method VARCHAR(20) NULL;
ALTER TABLE wallets ADD COLUMN default_destination_account VARCHAR(150) NULL;

ALTER TABLE services ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT FALSE;

INSERT INTO platform_settings (setting_key, setting_value, description) VALUES
    ('max_payout_amount', '10000.00', 'Maximum EGP amount a blogger can request in a single withdrawal'),
    ('min_settlement_amount', '100.00', 'Minimum EGP amount a doctor/clinic can submit for debt payment or prepaid top-up'),
    ('max_settlement_amount', '50000.00', 'Maximum EGP amount a doctor/clinic can submit in a single transfer'),
    ('max_featured_services_per_clinic', '3', 'Maximum number of Featured services a single clinic can highlight at once');
