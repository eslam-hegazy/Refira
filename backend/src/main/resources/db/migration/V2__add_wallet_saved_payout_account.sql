-- Add saved default payout wallet columns to wallets table (MySQL 8 & H2 compatible)
ALTER TABLE wallets ADD COLUMN default_payment_method VARCHAR(20) NULL;
ALTER TABLE wallets ADD COLUMN default_destination_account VARCHAR(150) NULL;
