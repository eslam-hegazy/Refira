-- Additional composite indexes for high-frequency WHERE / ORDER BY / cooldown queries
-- Complements existing V2 indexes without duplicating them.

CREATE INDEX idx_bookings_status_checkedin ON bookings (status, checked_in_at);
CREATE INDEX idx_bookings_phone_service_created ON bookings (patient_phone, service_id, created_at);
CREATE INDEX idx_bookings_phone_clinic_status ON bookings (patient_phone, clinic_id, status, created_at);
CREATE INDEX idx_services_approval_status_clinic ON services (approval_status, status, clinic_id);
CREATE INDEX idx_settlements_status_created ON clinic_settlements (status, created_at);
CREATE INDEX idx_payouts_status_created ON payout_requests (status, created_at);
