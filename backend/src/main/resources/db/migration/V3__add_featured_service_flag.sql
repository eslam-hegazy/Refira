-- Add is_featured flag to services so doctors can highlight featured offers (MySQL 8 & H2 compatible)
ALTER TABLE services ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT FALSE;
