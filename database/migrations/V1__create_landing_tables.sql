CREATE TABLE landing_leads (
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
    created_at         TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    CONSTRAINT uk_landing_leads_whatsapp UNIQUE (whatsapp_phone),
    CONSTRAINT ck_landing_leads_type CHECK (lead_type IN ('DOCTOR', 'BLOGGER')),
    CONSTRAINT ck_landing_leads_followers CHECK (followers_count IS NULL OR followers_count >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_landing_leads_type_created ON landing_leads (lead_type, created_at);

CREATE TABLE landing_lead_social_accounts (
    id              BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    lead_id         BIGINT       NOT NULL,
    platform        VARCHAR(20)  NOT NULL,
    profile_url     VARCHAR(300) NOT NULL,
    followers_count INT          NOT NULL DEFAULT 0,

    CONSTRAINT fk_landing_social_lead FOREIGN KEY (lead_id) REFERENCES landing_leads (id) ON DELETE CASCADE,
    CONSTRAINT uk_landing_social_platform UNIQUE (lead_id, platform),
    CONSTRAINT ck_landing_social_platform CHECK (platform IN ('INSTAGRAM', 'TIKTOK', 'YOUTUBE', 'FACEBOOK')),
    CONSTRAINT ck_landing_social_followers CHECK (followers_count >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_landing_social_lead_id ON landing_lead_social_accounts (lead_id);
