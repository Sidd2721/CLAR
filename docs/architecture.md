# CLAR System Architecture

For the full Problem Statement, module-by-module directory map, ER diagram, and decision sequence diagrams, see [PROBLEM_STATEMENT_AND_STRUCTURE.md](./PROBLEM_STATEMENT_AND_STRUCTURE.md).

## Layered Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["1. Presentation Layer ('The Pause')"]
        SingleFile["Single-File UI: frontend/index.html<br/>(Served at GET / — 11 hash routes, 12 views, zero build step)"]
        NextApp["Next.js 16 App Router: frontend/app/*<br/>(TypeScript + Tailwind + Playwright E2E)"]
    end

    subgraph API["2. API & Auth Layer (FastAPI + Pydantic v2 — 33 Paths / 37 Operations)"]
        Routers["/api/auth/* | /api/simulate* | /api/decisions* | /api/dashboard/summary<br/>/api/insights/monthly | /api/categories | /api/goals* | /api/profile*<br/>/api/sandbox/* | /api/benchmarks/* | /api/health, /healthz"]
    end

    subgraph Core["3. Domain & Benchmark Layer"]
        Engine["Deterministic Reasoning Engine<br/>(backend/reasoning/engine.py — zero I/O, zero clock)"]
        Bench["Fault-Isolated Benchmarks<br/>(backend/benchmarks/* — Decimal + TTL cache + fallback)"]
    end

    subgraph DB["4. Persistence Layer (SQLAlchemy — SQLite / PostgreSQL)"]
        Tables["users | profiles | goals | decision_logs<br/>decision_feedback | sandbox_scenarios | benchmark_cache"]
    end

    SingleFile -->|"Same-origin HTTP + Bearer HS256 JWT"| Routers
    NextApp -->|"Next.js rewrite /api/* + Bearer HS256 JWT"| Routers
    Routers --> Engine
    Routers --> Bench
    Routers --> Tables
    Bench -->|"TTL Cache (DB + memory fallback)"| Tables
```

## Key Architectural Invariants

1. **Deterministic Core:** `classify()` in `backend/reasoning/engine.py` imports only Python stdlib modules (`dataclasses`, `typing`) and has zero network, clock, or database side effects. Identical inputs always produce the identical verdict (`ALLOW`, `WARN`, or `REFLECT`).
2. **Essential Category Protection:** Essential categories (`rent`, `utilities`, `health`, `groceries`, `education`) or `is_essential=true` cap `REFLECT` down to `WARN` and use calm, supportive wording.
3. **Fault-Isolated Benchmarks:** External market/holiday providers (`gold-api.com`, `mfapi.in`, `frankfurter.app`, `calendarific.com`) are cached in `benchmark_cache` with a safe in-memory fallback and `Decimal` math. A dead upstream API never blocks or alters a spending verdict.
4. **Money Precision:** Monetary values in PostgreSQL (`DecisionLog`, `Goal`, `Profile`, `SandboxScenario`) include integer paise (`*_paise`) columns with non-negative `CheckConstraint`s, and benchmark calculators use `Decimal`.
5. **Practice & Guest Isolation:** `POST /api/simulate/guest`, `POST /api/sandbox/compute`, and `#/practice` never write to `decision_logs`, ensuring `GET /api/dashboard/summary` and `GET /api/insights/monthly` remain unpolluted.
6. **Single-Process & Split-Deploy Support:** Running `uvicorn backend.main:app` serves both `frontend/index.html` at `GET /` and `/api/*` from one process, while `frontend/next.config.mjs` supports standalone Vercel + Render deployment.
