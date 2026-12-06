# CLAR — Think Before You Spend (v1.0.0)

## 1. What CLAR Is (and What It Is Not)

CLAR ("Think Before You Spend") is a calm, deterministic pre-spending decision support web app. Before buying something, you enter the purchase amount, category, and whether it is an essential need; CLAR classifies the spend as **ALLOW**, **WARN**, or **REFLECT** alongside plain-language reasons, work-hours cost, savings goal delay, and illustrative gold and fixed-deposit alternatives.

**What CLAR is NOT:** CLAR is not an expense tracker, does not connect to banks or UPI/card accounts, never initiates or blocks payments, and never uses an LLM in the decision path.

---

## 2. Quick Start

Run the UI and API from a single FastAPI process:

```bash
# Recommended from the repository / package root:
python3 -m uvicorn backend.main:app --port 8000

# Or from inside backend/ (requires parent directory on PYTHONPATH):
cd backend && PYTHONPATH=.. python3 -m uvicorn main:app --port 8000
```

Open **http://127.0.0.1:8000** in your browser (serves `frontend/index.html` and `/api/*` from the same process; health check at `http://127.0.0.1:8000/api/health`).

---

## 3. Tests

Run the 60-test engine + API verification suite (from the repository/package root, or inside `backend/` with `PYTHONPATH=..`):

```bash
# From repository / package root:
python3 -m pytest backend/tests/test_engine.py backend/tests/test_api.py backend/tests/test_auth_jwt.py backend/reasoning/test_engine.py backend/schemas/test_schemas.py -q

# Or from inside backend/:
cd backend && PYTHONPATH=.. python3 -m pytest tests/test_engine.py tests/test_api.py -q
```

---

## 4. Environment

| Variable | Description | Default |
| --- | --- | --- |
| `DATABASE_URL` | SQLAlchemy database URL (SQLite default; PostgreSQL supported) | SQLite / `.env` configured URL |
| `JWT_SECRET_KEY` | Signing secret for HS256 JWT tokens (required in production; dev default in test harness) | Required in production |
| `JWT_EXPIRE_MINUTES` | JWT expiration window in minutes | `60` (per contract; `30` in `.env.example` / current config) |
| `GOOGLE_CLIENT_ID` | Optional Google OAuth Web Client ID; `POST /api/auth/google` returns `503` when unset | Unset / optional |
| `CLAR_ENV` / `APP_ENV` | Runtime environment (`development` / `production`) | `development` |

---

## 5. The Engine in Five Lines

1. **Frequency:** Checks how similar non-essential spends over the last 30 days compare to your monthly income.
2. **Micro-leak:** Annualizes small recurring everyday spends so habitual leaks are visible alongside larger items.
3. **Work effort:** Converts the purchase price into hours of work using your hourly earnings (or monthly income / monthly hours).
4. **Goal & budget alignment:** Measures discretionary budget share and how many months the spend pushes back your active savings goal.
5. **Reference anchor:** Shows illustrative gold grams and 1y/3y/5y fixed-deposit maturity for context (`weight = 0.0`, never alters the verdict).

**Same inputs, same answer, always.**

---

## 6. The API at a Glance (37 Operations Across 33 Paths)

- **Auth (6):** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/guest`, `POST /api/auth/google`, `GET /api/auth/me`, `POST /api/auth/logout`
- **Simulate (2):** `POST /api/simulate`, `POST /api/simulate/guest`
- **Categories (1):** `GET /api/categories`
- **Decisions (5):** `GET /api/decisions`, `GET /api/decisions/{decision_id}`, `POST /api/decisions/{decision_id}/outcome`, `GET /api/decisions/export/csv`, `DELETE /api/decisions/{decision_id}`
- **Dashboard (1):** `GET /api/dashboard/summary`
- **Insights (1):** `GET /api/insights/monthly`
- **Goals (5):** `GET /api/goals`, `POST /api/goals`, `PUT /api/goals/{goal_id}`, `DELETE /api/goals/{goal_id}`, `GET /api/goals/{goal_id}/impact`
- **Profile (4):** `GET /api/profile`, `PUT /api/profile`, `GET /api/profile/export`, `DELETE /api/profile/delete`
- **Sandbox (4):** `POST /api/sandbox/compute`, `POST /api/sandbox/save`, `GET /api/sandbox`, `DELETE /api/sandbox/{scenario_id}`
- **Benchmarks (7):** `GET /api/benchmarks/gold`, `GET /api/benchmarks/fd`, `GET /api/benchmarks/time-cost`, `GET /api/benchmarks/alternatives`, `GET /api/benchmarks/festivals`, `GET /api/benchmarks/currency`, `GET /api/benchmarks/sources`
- **Health (1):** `GET /api/health`

*(Plus `GET /` serving `frontend/index.html`, excluded from the OpenAPI schema.)*

---

## 7. Privacy Lifecycle

- **Export:** `GET /api/profile/export` downloads all user-entered JSON data (`user`, `profile`, `goals`, `decisions` with reasons, `outcomes`, `sandbox`); `GET /api/decisions/export/csv` exports all decisions as CSV.
- **Delete:** `DELETE /api/profile/delete` cascade-deletes the user and all owned rows across `users`, `profiles`, `goals`, `decision_logs`, `decision_feedback`, and `sandbox_scenarios`.

---

## 8. Honest Limitations

L1. Google Sign-In: verified endpoint, honest 503 until GOOGLE_CLIENT_ID is set. Local email+password auth stands in for this build.
L2. Live benchmark providers not called; illustrative defaults labelled with source + freshness everywhere; verdicts never depend on them.
L3. No Docker, CI, or Playwright files; verification was live + pytest.
L4. Frontend is one self-contained HTML file by design (2-hour window), not the Next.js production codebase.
L5. Engine thresholds are constants in code (version 1.0.0); no config UI.
L6. PBKDF2 password hashing (fine for the sandbox; Argon2 in production).

---

## 9. Documentation, Diagrams & Git History

- **Problem Statement, Structure & Diagrams:** [docs/PROBLEM_STATEMENT_AND_STRUCTURE.md](docs/PROBLEM_STATEMENT_AND_STRUCTURE.md)
- **System Architecture:** [docs/architecture.md](docs/architecture.md)
- **Decision Engine Specification:** [docs/decision-engine.md](docs/decision-engine.md)
- **API Contract:** [docs/api-contract.md](docs/api-contract.md)
- **Benchmark Sources & Caching:** [docs/benchmark-sources.md](docs/benchmark-sources.md)
- **Security & Threat Model:** [docs/security.md](docs/security.md)
- **Deployment Guide:** [docs/deployment.md](docs/deployment.md)
- **Git Branches, Pulls & Merge Log:** [docs/GIT_HISTORY.md](docs/GIT_HISTORY.md)

---

## 10. Next.js Frontend v2 ("Midnight Clarity")

- **Design System & Token Contract:** [docs/clar-design-skill/SKILL.md](docs/clar-design-skill/SKILL.md) (3 palettes: `indigo-night`, `ocean-ink`, `violet-dusk`; light & dark; WebGL hero + CSS/SVG fallback).
- **Google Sign-In Setup & Verification:** [docs/ux-test/google-login-check.md](docs/ux-test/google-login-check.md) (`/auth-config` runtime endpoint with `Cache-Control: no-store`, COOP/CSP headers, and `scripts/verify_live.mjs`).
- **UX Testing & Data Transparency:** [docs/ux-test/README.md](docs/ux-test/README.md) & [docs/ux-test/data-stored.md](docs/ux-test/data-stored.md).
- **Third-Party Licenses:** [frontend/THIRD_PARTY_NOTICES.md](frontend/THIRD_PARTY_NOTICES.md).
