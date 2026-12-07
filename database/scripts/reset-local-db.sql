-- =============================================================================
-- Refira Local Database Reset Script (MySQL Workbench / CLI)
-- WARNING: Local development ONLY. Never run in production (Railway)!
-- After running this script, restart the backend (`backend/`) so Flyway V1..V5
-- recreates all 17 tables and seeds demo data automatically.
-- =============================================================================

DROP DATABASE IF EXISTS refira;
CREATE DATABASE refira CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE refira;
