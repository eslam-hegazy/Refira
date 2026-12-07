-- Test-only copy of landing tables so dashboard-backend tests can verify lead conversion in H2.
CREATE TABLE IF NOT EXISTS landing_leads (
    id                 BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    lead_type          VARCHAR(20)  NOT NULL,
    full_name          VARCHAR(120) NOT NULL,
    entity_name        VARCHAR(150) NULL,
    specialty_or_niche VARCHAR(80)  NULL,
    city               VARCHAR(80)  NULL,
    whatsapp_phone     VARCHAR(11)  NOT NULL,
    platform           VARCHAR(20)  NULL,
    social_url         VARCHAR(300) NULL,
    followers_count    INT          NULL,
    terms_accepted     BOOLEAN      NOT NULL DEFAULT TRUE,
    source_ip          VARCHAR(64)  NULL,
    created_at         TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
);

CREATE TABLE IF NOT EXISTS landing_lead_social_accounts (
    id              BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    lead_id         BIGINT       NOT NULL,
    platform        VARCHAR(20)  NOT NULL,
    profile_url     VARCHAR(300) NOT NULL,
    followers_count INT          NOT NULL DEFAULT 0
);
