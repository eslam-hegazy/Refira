# Refira — GitHub & Live Public Deployment Guide

This guide takes Refira from your local machine to a live public HTTPS URL that anyone outside your network can open and register on.

---

## Step 1: Push to GitHub

1. Create a new empty repository on GitHub (e.g., `Refira` — Public or Private, **do not** add README/.gitignore since they already exist).
2. Run inside `d:\Refira`:
   ```powershell
   git remote add origin https://github.com/<YOUR_USERNAME>/Refira.git
   git push -u origin main
   ```

---

## Step 2: Deploy Backend + MySQL 8 (Railway — Recommended)

Railway hosts **both** your Spring Boot `Dockerfile` and a managed **MySQL 8** database in one project.

1. Go to https://railway.app and sign in with GitHub.
2. Click **New Project** -> **Deploy from GitHub repo** -> select `Refira`.
3. In the service settings:
   - **Root Directory:** `landing/landing-backend`
   - Railway auto-detects `Dockerfile` and builds Java 21 + Spring Boot.
4. Click **+ New** -> **Database** -> **Add MySQL** (in the same Railway project).
5. Open your Spring Boot service -> **Variables** tab and add:
   ```env
   SPRING_PROFILES_ACTIVE=prod
   PORT=8081
   DATABASE_URL=jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}?useUnicode=true&characterEncoding=UTF-8&serverTimezone=UTC
   DATABASE_USERNAME=${{MySQL.MYSQLUSER}}
   DATABASE_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   CORS_ALLOWED_ORIGINS=https://your-vercel-app.vercel.app
   ADMIN_API_KEY=choose-a-strong-random-key
   TRUST_PROXY=true
   SWAGGER_ENABLED=true
   ```
6. Go to **Settings** -> **Networking** -> **Generate Domain**. You will get a public HTTPS URL like:
   `https://refira-landing-backend.up.railway.app`
7. Test `https://refira-landing-backend.up.railway.app/actuator/health` -> `{"status":"UP"}`.

---

## Step 3: Deploy Frontend (Vercel — Free Forever)

1. Go to https://vercel.com and sign in with GitHub.
2. Click **Add New...** -> **Project** -> import `Refira`.
3. Configure:
   - **Framework Preset:** Vite
   - **Root Directory:** `landing/landing-frontend`
   - **Environment Variable:**
     - Name: `VITE_API_BASE_URL`
     - Value: `https://refira-landing-backend.up.railway.app` (your Railway backend URL from Step 2, no trailing slash)
4. Click **Deploy**.
5. Copy your live Vercel URL (e.g., `https://refira.vercel.app`) and paste it into Railway's `CORS_ALLOWED_ORIGINS` variable so the backend accepts requests from your live site.

Now anyone in the world can open `https://refira.vercel.app`, switch AR/EN, register as a Doctor or Multi-Platform Blogger, and their data will be stored directly in your cloud MySQL 8 database!
