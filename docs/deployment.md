# CLAR Production Deployment Guide (Neon + Render + Vercel)

This guide covers deploying CLAR on **free tiers only** using **Neon** (PostgreSQL), **Render** (FastAPI backend), and **Vercel** (Next.js frontend).

---

## Free-Tier Quotas

| Service | Resource | Free-Tier Quota | Notes |
|---|---|---|---|
| **Neon** | PostgreSQL 16 | **1 GB storage / 100 compute-hours/month** | Auto-suspends after inactivity; wakes on first query. |
| **Render** | Web Service | **750 instance-hours/month** | Spins down after 15 min idle (cold start ~30-50s). |
| **Vercel** | Hobby Plan | **100 GB bandwidth, serverless rewrites** | Non-commercial / hobby usage. |
| **Calendarific** | India Holidays API | **500 calls/month** | Cached for 7 days in `benchmark_cache`. |
| **Gold (`gold-api.com`)** | Spot Gold XAU/INR | **No API key required** | Cached for 1 hour in `benchmark_cache`. |
| **MFAPI / Frankfurter** | MF NAV / FX Rate | **No API key required** | Cached for 24 hours; disabled unless feature-flagged. |

---

## Step 1: Database (Neon PostgreSQL)

1. Open [Neon Console](https://console.neon.tech) and select your project.
2. **Rotate the database password** (Settings -> Reset Password) if using an existing project.
3. Copy the pooled or direct connection string and format it for SQLAlchemy + psycopg2:
   `postgresql+psycopg2://<user>:<new_password>@<host>/<db>?sslmode=require`
4. Keep this `DATABASE_URL` ready for Render — never commit it to git.

---

## Step 2: Backend (Render)

1. In [Render Dashboard](https://dashboard.render.com), click **New + -> Blueprint** (or **Web Service**) and connect this repository. `render.yaml` is at the repo root.
2. Verify build & start commands:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `alembic upgrade head && uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/healthz`
3. Set the following **Environment Variables** in Render:

| Variable | Value / Source | Secret? |
|---|---|---|
| `APP_ENV` | `production` | No |
| `DATABASE_URL` | `postgresql+psycopg2://...` from Neon | **Yes** |
| `JWT_SECRET_KEY` | Auto-generated 32+ byte secret (`generateValue: true`) | **Yes** |
| `JWT_ALGORITHM` | `HS256` | No |
| `JWT_EXPIRE_MINUTES` | `30` | No |
| `GOOGLE_CLIENT_ID` | `<client-id>.apps.googleusercontent.com` from Google Cloud | No |
| `CALENDARIFIC_API_KEY` | Optional; from calendarific.com | **Yes** |

4. Click **Deploy** and wait for `/healthz` to return `{"status":"ok","database":"up"}`.

### Render Cold-Start & `/healthz` Warm-Up

Render's free tier spins down the container after 15 minutes without HTTP traffic, causing a ~30-50 second cold start on the next request.
- Point an external uptime monitor (or manual pre-demo ping) at `GET https://<your-render-service>.onrender.com/healthz` every 10-14 minutes during active demos to keep both Render and Neon warm.

---

## Step 3: Frontend (Vercel)

1. In [Vercel Dashboard](https://vercel.com), click **Add New... -> Project** and import this repository.
2. Set **Root Directory** to `frontend`.
3. Set the following **Environment Variables** in Vercel:

| Variable | Value |
|---|---|
| `BACKEND_URL` | `https://<your-render-service>.onrender.com` (no trailing slash) |
| `NEXT_PUBLIC_API_BASE_URL` | `/api` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Same `<client-id>.apps.googleusercontent.com` as backend |
| `NEXT_PUBLIC_APP_ENV` | `production` |

4. Click **Deploy**.

---

## Step 4: Google Cloud OAuth Authorized Origins

1. Open [Google Cloud Console -> APIs & Services -> Credentials](https://console.cloud.google.com/apis/credentials).
2. Edit your OAuth 2.0 Client ID.
3. Under **Authorized JavaScript origins**, add your Vercel production URL (e.g. `https://clar-app.vercel.app`).
4. Save changes (propagation takes 1-5 minutes).

---

## Rollback Procedure

- **Vercel:** Open the project -> **Deployments** -> find the last known-good deployment -> click `...` -> **Promote to Production**.
- **Render:** Open the service -> **Events / Deploys** -> select the previous healthy deploy -> click **Rollback to this deploy**.
- **Database (Alembic):** Only if a schema migration must be reverted, run `alembic downgrade -1` against `DATABASE_URL` from a trusted shell (do not run automatically on boot).
