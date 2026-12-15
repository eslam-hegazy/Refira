-- V16: Soft-delete support (hide from UI while preserving full DB records for audit)
ALTER TABLE users ADD COLUMN deleted_at TIMESTAMP NULL;
ALTER TABLE landing_leads ADD COLUMN deleted_at TIMESTAMP NULL;

CREATE INDEX idx_users_deleted_at ON users (deleted_at);
CREATE INDEX idx_landing_leads_deleted_at ON landing_leads (deleted_at);
