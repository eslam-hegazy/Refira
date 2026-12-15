-- Saved payout/settlement wallets (InstaPay / Vodafone Cash / E-Wallet) for Doctors and Bloggers
ALTER TABLE users ADD COLUMN saved_wallets_json TEXT NULL;
