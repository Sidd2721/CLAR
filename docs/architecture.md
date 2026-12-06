# CLAR System Architecture

## Layered Architecture Diagram

```
+-----------------------------------------------------------------------+
|  1. Presentation Layer (Vercel / Next.js 16 App Router + Tailwind)    |
|     - Pages: /, /login, /app, /dashboard, /insights, /sandbox         |
|     - PersonaContext (presentation-only: aspirant / family / senior)  |
|     - Same-origin fetch to /api/* (rewritten via BACKEND_URL)         |
+-----------------------------------+-----------------------------------+
                                    | HTTPS + Bearer JWT (HS256)
                                    v
+-----------------------------------------------------------------------+
|  2. API & Auth Layer (Render / FastAPI + Pydantic v2)                 |
|     - /api/auth/* (Google ID token -> CLAR JWT; dev login gated)      |
|     - /api/simulate, /api/simulate/guest, /api/sandbox/*              |
|     - /api/decisions, /api/dashboard/summary, /api/insights/monthly   |
|     - /api/goals, /api/profile, /api/me, /api/benchmarks/*            |
|     - /health, /healthz (DB connectivity check)                       |
+-------------------+-------------------------------+-------------------+
                    |                               |
                    v                               v
+-----------------------------------+   +-------------------------------+
|  3. Domain & Reasoning Layer      |   |  4. Benchmark & Context Layer |
|     - backend/reasoning/engine.py |   |     - backend/benchmarks/*    |
|     - 5 pure deterministic rules  |   |     - Unified response shape  |
|     - Integer paise / Decimal     |   |     - DB-backed cache +       |
|     - Zero external I/O           |   |       in-memory fallback      |
+-------------------+---------------+   +---------------+---------------+
                    |                                   |
                    +-----------------+-----------------+
                                      v
+-----------------------------------------------------------------------+
|  5. Persistence Layer (Neon PostgreSQL 16 / SQLAlchemy + Alembic)     |
|     - Tables: users, profiles, goals, decision_logs,                  |
|       sandbox_scenarios, benchmark_cache                              |
|     - Money stored as integer paise (amount_paise)                    |
+-----------------------------------------------------------------------+
```

## Key Architectural Invariants

1. **Deterministic Core:** `evaluate_intent()` in `backend/reasoning/engine.py` has zero network or database side effects. Identical inputs always produce the identical verdict (`ALLOW`, `WARN`, or `REFLECT`).
2. **Fault-Isolated Benchmarks:** External market/holiday providers (`gold-api.com`, `mfapi.in`, `frankfurter.app`, `calendarific.com`) are cached in `benchmark_cache` with a safe in-memory fallback. A dead upstream API never blocks or alters a spending verdict.
3. **Money Precision:** Monetary values in PostgreSQL (`DecisionLog`, `Goal`, `Profile`, `SandboxScenario`) are stored as integer paise (`amount_paise`) or `Decimal` in calculators — never `float`.
4. **Sandbox Isolation:** `/api/sandbox/*` writes only to `sandbox_scenarios` and never pollutes `decision_logs`, `dashboard/summary`, or `insights/monthly`.
