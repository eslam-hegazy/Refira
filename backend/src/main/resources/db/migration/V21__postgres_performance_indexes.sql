-- V21: PostgreSQL composite performance indexes for high-traffic Admin, Finance, Clinic, Blogger & Catalog queries

CREATE INDEX IF NOT EXISTS idx_bookings_status_checked_in
    ON bookings (status, checked_in_at, created_at);

CREATE INDEX IF NOT EXISTS idx_bookings_clinic_status_created
    ON bookings (clinic_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_blogger_status_created
    ON bookings (blogger_user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_settlements_status_reviewed_created
    ON clinic_settlements (status, reviewed_at, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payouts_status_reviewed_created
    ON payout_requests (status, reviewed_at, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_services_clinic_status_approval
    ON services (clinic_id, status, approval_status);

CREATE INDEX IF NOT EXISTS idx_clinics_status_owner
    ON clinics (status, owner_user_id);

CREATE INDEX IF NOT EXISTS idx_users_role_status_deleted
    ON users (role, status, deleted_at);
