-- Persistent database storage for uploaded files (clinic verification docs, clinic photos, payment receipts)
-- so files survive ephemeral container redeploys (Railway) and work across multi-instance deployments,
-- plus composite indexes for fast paginated admin directory & search queries.

CREATE TABLE uploaded_files (
    id           BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    category     VARCHAR(40)  NOT NULL,
    filename     VARCHAR(80)  NOT NULL,
    content_type VARCHAR(80)  NOT NULL,
    size_bytes   BIGINT       NOT NULL,
    data         MEDIUMBLOB   NOT NULL,
    created_at   TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_uploaded_files_cat_name UNIQUE (category, filename)
);

CREATE INDEX idx_users_role_created ON users (role, created_at);
CREATE INDEX idx_clinics_owner_user ON clinics (owner_user_id);
CREATE INDEX idx_affiliate_links_blogger_clicks ON affiliate_links (blogger_user_id, clicks_count);
