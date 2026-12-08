# Refira — Automated Backup & Server Migration Guide

## 1. Current Production Infrastructure
- **Database:** TiDB Cloud Starter (`refira-mysql`, AWS Frankfurt `eu-central-1`, MySQL 8 wire-compatible, `$0/month` free tier).
- **Backend:** Railway (`https://refira-production.up.railway.app`, Spring Boot 3.4.5 unified backend in `backend/`).
- **Frontends (Vercel):**
  - Landing: `https://refira-tau.vercel.app`
  - Website Marketplace: `https://refira-website.vercel.app`
  - Dashboard Portal: `https://refira-dashboard.vercel.app`

## 2. Automated Off-Site Encrypted Backups (Every 6 Hours)
- **Workflow File:** `.github/workflows/daily-db-backup.yml`
- **Schedule:** Every 6 hours (`0 */6 * * *` UTC) + manual trigger (`workflow_dispatch`).
- **Actions URL:** `https://github.com/eslam-hegazy/Refira/actions/workflows/daily-db-backup.yml`
- **Storage:** GitHub Actions Artifacts (`refira-backup-YYYYMMDD-HHMMSS.zip.enc`), retained for **90 days** outside Railway and TiDB Cloud.
- **Encryption:** AES-256-CBC (`openssl enc -aes-256-cbc -pbkdf2 -salt`) using the `BACKUP_ENCRYPTION_KEY` repository secret.
- **Required GitHub Repo Secrets:**
  - `BACKUP_API_BASE_URL`
  - `BACKUP_ADMIN_EMAIL`
  - `BACKUP_ADMIN_PASSWORD`
  - `BACKUP_ENCRYPTION_KEY` *(Keep a private copy of this key in a password manager — GitHub Secrets are write-only and cannot be viewed again after saving.)*

## 3. Contents of Each Backup ZIP (After Decryption)
Each `.zip` exported by `GET /api/v1/admin/backup/export` contains:
- `manifest.json` — table list, row counts, export timestamp.
- `tables/*.ndjson` — portable per-table newline-delimited JSON used by 1-click Admin Import (`POST /api/v1/admin/backup/import`).
- `restore-mysql.sql` — standard MySQL 8 / TiDB SQL script (`SET FOREIGN_KEY_CHECKS=0; TRUNCATE ...; INSERT ...;`) for direct CLI restore onto any MySQL 8 or TiDB server.

## 4. How to Migrate to a New Server / Database
1. **Download Latest Backup:**
   - Open `https://github.com/eslam-hegazy/Refira/actions/workflows/daily-db-backup.yml`.
   - Open the latest green run and download the `refira-backup-*.zip.enc` artifact (GitHub wraps artifacts in an outer `.zip`; extract it to get `refira-backup-*.zip.enc`).
2. **Decrypt the Backup:**
   ```bash
   openssl enc -d -aes-256-cbc -pbkdf2 \
     -in refira-backup-YYYYMMDD-HHMMSS.zip.enc \
     -out refira-backup.zip \
     -pass pass:<BACKUP_ENCRYPTION_KEY>
   ```
3. **Restore on the New Server (Choose Either Method):**
   - **Method A (1-Click Admin Dashboard):** Deploy the backend connected to the new MySQL 8 / TiDB database (Flyway auto-creates all tables), sign in as Super Admin on `/admin/settings`, and upload `refira-backup.zip` via **Import Backup**.
   - **Method B (Direct MySQL CLI):** Unzip `refira-backup.zip` and run:
     ```bash
     mysql -h <NEW_HOST> -P <NEW_PORT> -u <NEW_USER> -p <NEW_DB> < restore-mysql.sql
     ```
4. **Update `BACKUP_API_BASE_URL` Secret** on GitHub if the backend domain changes so the 6-hour backups continue automatically on the new server.
