-- Track whether Admin / Sales has contacted each Landing Page Lead (+ optional follow-up notes)

ALTER TABLE landing_leads ADD COLUMN contacted BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE landing_leads ADD COLUMN contacted_at TIMESTAMP(6) NULL;
ALTER TABLE landing_leads ADD COLUMN admin_notes VARCHAR(500) NULL;

CREATE INDEX idx_landing_leads_contacted ON landing_leads (contacted, created_at);
