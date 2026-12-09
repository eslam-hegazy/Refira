-- Autonomous AI Social Media Marketing & Auto-Publishing Module (SUPER_ADMIN only)
-- All temporary media (AI-generated images or user-uploaded videos) are stored in `uploaded_files`
-- under category='social-temp' and auto-purged immediately after publish (or after 10 days).

CREATE TABLE social_brand_profile (
    id                       BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    brand_name               VARCHAR(120) NOT NULL DEFAULT 'Refira',
    business_idea            TEXT         NOT NULL,
    target_audience          TEXT         NULL,
    brand_tone               VARCHAR(120) NOT NULL DEFAULT 'مصري احترافي وودود يركز على الثقة والنتائج',
    brand_colors             VARCHAR(120) NOT NULL DEFAULT '#0F4C5C (Teal), #F59E0B (Gold)',
    default_language         VARCHAR(20)  NOT NULL DEFAULT 'AR_EG',
    posts_per_week           INT          NOT NULL DEFAULT 5,
    week_start_day           VARCHAR(16)  NOT NULL DEFAULT 'SATURDAY',
    autopilot_enabled        BOOLEAN      NOT NULL DEFAULT TRUE,
    auto_generate_images     BOOLEAN      NOT NULL DEFAULT TRUE,
    owner_whatsapp_phone     VARCHAR(30)  NULL,
    default_platforms_json   VARCHAR(200) NOT NULL DEFAULT '["FACEBOOK","INSTAGRAM","LINKEDIN"]',
    updated_by_user_id       BIGINT       NULL,
    updated_at               TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
);

CREATE TABLE social_brand_accounts (
    id                      BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    platform                VARCHAR(20)  NOT NULL,
    external_account_id     VARCHAR(120) NOT NULL,
    account_name            VARCHAR(150) NOT NULL,
    account_handle          VARCHAR(120) NULL,
    avatar_url              VARCHAR(500) NULL,
    access_token_enc        TEXT         NOT NULL,
    refresh_token_enc       TEXT         NULL,
    token_expires_at        TIMESTAMP(6) NULL,
    scopes                  VARCHAR(500) NULL,
    status                  VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    last_refreshed_at       TIMESTAMP(6) NULL,
    last_error              VARCHAR(500) NULL,
    connected_by_user_id    BIGINT       NOT NULL,
    created_at              TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at              TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_social_account_platform_ext UNIQUE (platform, external_account_id)
);

CREATE TABLE social_weekly_sprints (
    id                      BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    week_start_date         DATE         NOT NULL,
    target_platforms_json   VARCHAR(200) NOT NULL,
    language_mode           VARCHAR(20)  NOT NULL DEFAULT 'AR_EG',
    text_notes              TEXT         NULL,
    has_voice_note          BOOLEAN      NOT NULL DEFAULT FALSE,
    uploaded_images_count   INT          NOT NULL DEFAULT 0,
    strategy_summary        TEXT         NULL,
    gemini_model            VARCHAR(60)  NOT NULL DEFAULT 'gemini-2.5-flash',
    prompt_tokens           INT          NULL,
    output_tokens           INT          NULL,
    triggered_by            VARCHAR(20)  NOT NULL DEFAULT 'MANUAL',
    status                  VARCHAR(20)  NOT NULL DEFAULT 'READY',
    error_message           VARCHAR(500) NULL,
    created_by_user_id      BIGINT       NULL,
    created_at              TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
);

CREATE TABLE social_scheduled_posts (
    id                      BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    sprint_id               BIGINT       NOT NULL,
    brand_account_id        BIGINT       NULL,
    platform                VARCHAR(20)  NOT NULL,
    audience_segment        VARCHAR(30)  NULL,
    scheduled_at            TIMESTAMP(6) NOT NULL,
    hook                    VARCHAR(300) NULL,
    caption_body            TEXT         NOT NULL,
    call_to_action          VARCHAR(300) NULL,
    hashtags                VARCHAR(500) NULL,
    utm_url                 VARCHAR(500) NULL,
    media_type              VARCHAR(20)  NOT NULL DEFAULT 'IMAGE',
    temp_media_filename     VARCHAR(120) NULL,
    media_url               VARCHAR(500) NULL,
    visual_direction        TEXT         NULL,
    media_buyer_reason      VARCHAR(400) NULL,
    status                  VARCHAR(20)  NOT NULL DEFAULT 'PENDING_REVIEW',
    retry_count             INT          NOT NULL DEFAULT 0,
    external_post_id        VARCHAR(150) NULL,
    external_post_url       VARCHAR(500) NULL,
    last_error              VARCHAR(500) NULL,
    published_at            TIMESTAMP(6) NULL,
    created_at              TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at              TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_social_post_sprint FOREIGN KEY (sprint_id) REFERENCES social_weekly_sprints (id) ON DELETE CASCADE,
    CONSTRAINT fk_social_post_account FOREIGN KEY (brand_account_id) REFERENCES social_brand_accounts (id) ON DELETE SET NULL
);

CREATE INDEX idx_social_posts_due ON social_scheduled_posts (status, scheduled_at);
CREATE INDEX idx_social_posts_sprint ON social_scheduled_posts (sprint_id, scheduled_at);

CREATE TABLE social_publish_logs (
    id                      BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    post_id                 BIGINT       NOT NULL,
    attempt_number          INT          NOT NULL,
    http_status             INT          NULL,
    success                 BOOLEAN      NOT NULL,
    provider_response       TEXT         NULL,
    created_at              TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_social_publog_post FOREIGN KEY (post_id) REFERENCES social_scheduled_posts (id) ON DELETE CASCADE
);
