# CLAR Security & Threat Model

## Privacy Non-Negotiables

1. **No Bank Access:** CLAR never connects to bank accounts, cards, UPI handles, or account aggregators.
2. **No Payments:** CLAR never initiates, processes, holds, or blocks any payment.
3. **No Transaction Tracking:** CLAR never scrapes messages or tracks background transactions.

---

## Threat Model & Controls

| Threat | Mitigation | Implementation |
|---|---|---|
| **Token Forgery / Replay** | Short-lived `HS256` JWT (`30m` default) with `iss="clar"` and `aud="clar-api"`; Google ID token verified against `GOOGLE_CLIENT_ID`. | `backend/core/security.py` |
| **Dev Auth Bypass in Production** | `APP_ENV=production` disables dev-token acceptance on `POST /api/auth/login` (falls through to Google token verification -> `401` on dev tokens). `NEXT_PUBLIC_APP_ENV=production` disables `POST /local-auth` (`403`). | `backend/routers/auth.py`, `frontend/app/local-auth/route.ts` |
| **Cross-User Data Access (IDOR)** | Every query for `DecisionLog`, `Goal`, `Profile`, `SandboxScenario`, and `insights` filters by `user_id == UUID(user["user_id"])`. | `backend/routers/*`, `backend/db/repository.py` |
| **Secret Leakage in Logs** | `calendarific.py` catches `httpx.HTTPError` and logs only exception class name (`type(exc).__name__`), never the request URL or `api_key`. `.gitignore` excludes `.env`, `.env.*`, `*.db`. | `backend/benchmarks/providers/calendarific.py`, `.gitignore` |
| **Float Rounding Drift** | All persisted money uses integer paise (`amount_paise`) or `Decimal`. | `backend/db/models.py`, `backend/benchmarks/*` |
| **Malformed / Negative Inputs** | Pydantic v2 schemas enforce `extra="forbid"` and positive numeric bounds (`422` on invalid payloads). | `backend/schemas/*` |

---

## Secret History & Rotation

- **Neon `DATABASE_URL` (Rotated 2026-12-06):** An earlier Neon connection string was exposed in a development chat session. The Neon database password must be rotated in the Neon Console and the updated `DATABASE_URL` pasted directly into Render's Environment Variables (never committed to git or pasted into chat/logs).
- **`JWT_SECRET_KEY`:** Must be a unique 32+ byte random string per environment (`render.yaml` uses `generateValue: true` on Render).
- **`GOOGLE_CLIENT_ID`:** Public OAuth Client ID (no client secret needed for ID token verification), paired with authorized JavaScript origins in Google Cloud Console.

---

## Production Hardening Checklist

- [x] `APP_ENV=production` disables dev-token login in `backend/routers/auth.py`.
- [x] `NEXT_PUBLIC_APP_ENV=production` returns `403` on `frontend/app/local-auth/route.ts`.
- [x] `calendarific.py` redacts `api_key` from error logs.
- [ ] **Pending (Backend/Frontend code owners):** Restrict `CORSMiddleware` `allow_origins` in `backend/main.py` to the live Vercel origin, add rate limiting on `/api/auth/*` and `/api/simulate/*`, and add security headers (`CSP` with `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`) in `frontend/next.config.mjs`.
