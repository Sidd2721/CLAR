# CLAR Test Suite & CI Guide

## 1. Test Harness Architecture (K21 & K23)

The Playwright E2E suite (`frontend/playwright.config.ts`) manages both servers via `webServer`:
- **Backend (`http://127.0.0.1:8001`)**: Launched by `frontend/e2e/test_backend_server.py` against a disposable test database — **never** production Neon:
  - **Local (Docker off / K23 workaround):** In-memory SQLite (`sqlite:///:memory:`) with `StaticPool` via `app.dependency_overrides[get_db]`.
  - **CI (`E2E_USE_POSTGRES=1`):** Ephemeral PostgreSQL 16 service container via `DATABASE_URL`.
- **Frontend (`http://127.0.0.1:3001`)**: Production Next.js server (`next start -p 3001 -H 127.0.0.1`), automatically building `.next` if `BUILD_ID` is missing.

## 2. E2E Specs (`frontend/e2e/a4_*.spec.ts`)

| Spec | Coverage |
| --- | --- |
| `a4_core_journey.spec.ts` | Dev-token sign-in, spending check with verdict & reasons, recording outcome (`Waiting`), `/overview` history verification, sign out. |
| `a4_determinism.spec.ts` | Submits the exact same input twice; asserts identical verdict and identical `reasons[]` word for word. |
| `a4_trust_regressions.spec.ts` | 25-decision uncapped totals (`₹25,000` not capped at 20), cross-device outcome persistence, strict user A/B tenant isolation, practice mode (`/sandbox`) writes nothing to DB. |
| `a4_guest.spec.ts` | Landing preview (`/`) computes work hours with zero `/api/` requests; guest check (`POST /api/simulate/guest`) returns verdict and writes nothing to DB. |
| `a4_recovery.spec.ts` | Session expiry mid-form restores draft after re-login; `"Using example numbers"` banner visible until profile numbers are saved. |
| `a4_a11y.spec.ts` | `axe-core` scan across `/`, `/login`, `/overview`, `/check` (form + result), `/insights`, `/sandbox` asserting 0 critical findings. |
| `v2_gates.spec.ts` | v2 gates: Google stubbed auth (401/503/network/unconfigured/blocked timeout), `parseIndianAmount` checks, WebGL-off hero poster fallback, reduced-motion, 3 palettes x 2 modes axe & 0 horizontal overflow (`390`/`768`/`1440`), `data-atmosphere` transitions, and failure matrix recovery. |

### Automated Scripts (Repo Root)

```bash
node scripts/contrast.mjs                     # WCAG contrast across 3 palettes x 2 modes
node scripts/verify_live.mjs http://127.0.0.1:8000  # Live SSR + /auth-config + /api/health smoke
```

## 3. Running Locally

### Backend (`pytest`)
```bash
.venv\Scripts\python.exe -m pytest
```

### Frontend Typecheck & Build
```bash
cd frontend
npm run test:unit   # tsc --noEmit
npm run build       # next build
```

### Playwright E2E
```bash
cd frontend
npx playwright test e2e/a4_
```

### Lighthouse Mobile Landing
```bash
cd frontend
npm run test:lighthouse
```

## 4. CI Workflow (`.github/workflows/ci.yml`)

Runs on every `push` and `pull_request` to `main`/`master` with a 15-minute timeout:
- `backend-pytest`: Python 3.10 (pip cached) + Postgres 16 service -> `pytest`.
- `frontend-and-e2e`: Python 3.10 (pip cached) + Node 20 (npm cached) + Postgres 16 service -> `tsc --noEmit`, `next build`, `npx playwright test e2e/a4_`.
- Secrets (`JWT_SECRET_KEY`, `GOOGLE_CLIENT_ID`) are referenced via GitHub repository secrets only.
