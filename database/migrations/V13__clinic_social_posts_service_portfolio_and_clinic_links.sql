-- V13: Clinic Social Links, Clinic Before/After Posts, Service Portfolio, and Clinic-Level Affiliate Links
ALTER TABLE clinics
    ADD COLUMN social_links_json TEXT NULL;

ALTER TABLE services
    ADD COLUMN portfolio_json TEXT NULL;

CREATE TABLE clinic_posts (
    id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    clinic_id        BIGINT       NOT NULL,
    title            VARCHAR(180) NOT NULL,
    description      VARCHAR(1000) NULL,
    specialty        VARCHAR(80)  NULL,
    before_image_url VARCHAR(500) NULL,
    after_image_url  VARCHAR(500) NOT NULL,
    created_at       TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT fk_clinic_posts_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id) ON DELETE CASCADE,
    INDEX idx_clinic_posts_clinic (clinic_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE affiliate_links
    MODIFY COLUMN service_id BIGINT NULL;

ALTER TABLE affiliate_links
    ADD COLUMN link_type VARCHAR(20) NOT NULL DEFAULT 'SERVICE';

CREATE INDEX idx_affiliate_links_blogger_clinic_type
    ON affiliate_links (blogger_user_id, clinic_id, link_type);
