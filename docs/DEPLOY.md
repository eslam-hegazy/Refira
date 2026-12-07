# Refira — GitHub & Live Public Deployment Guide

This guide deploys **one unified Spring Boot backend** (`backend/`) + **one MySQL 8 database** on Railway, serving all three Refira frontends (`landing/`, `website/`, `dashboard/`) on Vercel.

---

## Step 1: Push to GitHub

```powershell
git status
git add .
git commit -m "Organize monorepo into backend, database, landing, website, dashboard"
git push origin main
```

---

## Step 2: Deploy Unified Backend + MySQL 8 (Railway)

Railway hosts **one** Spring Boot service (`backend/`) connected to **one** managed **MySQL 8** database. Flyway automatically migrates `V1`–`V5` (preserving any existing `V1` landing table checksum).

1. Go to https://railway.app and open your Refira project (or create **New Project** -> **Deploy from GitHub repo** -> select `Refira`).
2. In the Spring Boot service settings:
   - **Root Directory:** `backend` *(update from the old `landing/landing-backend` if already deployed)*
   - Railway auto-detects `Dockerfile` (Java 21 + Spring Boot, no Swagger, pre-created `/app/uploads` folder).
3. Ensure **MySQL** is attached in the same Railway project.
4. Open your Spring Boot service -> **Variables** tab and set:
   ```env
   SPRING_PROFILES_ACTIVE=prod
   PORT=8081
   DATABASE_URL=jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}?useUnicode=true&characterEncoding=UTF-8&serverTimezone=UTC
   DATABASE_USERNAME=${{MySQL.MYSQLUSER}}
   DATABASE_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   CORS_ALLOWED_ORIGINS=https://your-landing.vercel.app,https://your-website.vercel.app,https://your-dashboard.vercel.app
   JWT_SECRET=generate-a-strong-random-secret-at-least-64-characters-long
   COOKIE_SECURE=true
   COOKIE_SAME_SITE=None
   TRUST_PROXY=true
   WEBSITE_BASE_URL=https://your-website.vercel.app
   PUBLIC_BASE_URL=https://your-backend.up.railway.app
   SUPER_ADMIN_EMAIL=admin@refira.com
   SUPER_ADMIN_PASSWORD=ChooseAStrongAdminPassword123!
   DEMO_SEED_ENABLED=false
   ```
5. Verify health at `https://your-backend.up.railway.app/actuator/health` -> `{"status":"UP"}`.

---

## Step 3: Deploy the 3 Frontends on Vercel (All Point to the Same Backend)

Create 3 Vercel projects from the same `Refira` repo, all sharing the exact same `VITE_API_BASE_URL=https://your-backend.up.railway.app` (no trailing slash):

| Vercel Project | Root Directory | Framework | Env Variable |
|---|---|---|---|
| **Landing** | `landing` *(update from old `landing/landing-frontend`)* | Vite | `VITE_API_BASE_URL=https://your-backend.up.railway.app` |
| **Website (Marketplace)** | `website` | Vite | `VITE_API_BASE_URL=https://your-backend.up.railway.app` |
| **Dashboard (Portal)** | `dashboard` | Vite | `VITE_API_BASE_URL=https://your-backend.up.railway.app` |

After deploying, paste all three Vercel URLs (comma-separated, no trailing slashes) into Railway's `CORS_ALLOWED_ORIGINS` variable and set `WEBSITE_BASE_URL` to your Website Vercel URL so Blogger referral links point directly to your live marketplace!
