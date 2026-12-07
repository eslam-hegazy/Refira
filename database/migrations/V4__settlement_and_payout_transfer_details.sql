-- Add doctor sender account on clinic settlements and admin receipt screenshot on blogger payouts
ALTER TABLE clinic_settlements ADD COLUMN sender_account VARCHAR(150) NULL;
ALTER TABLE payout_requests ADD COLUMN receipt_url VARCHAR(400) NULL;
