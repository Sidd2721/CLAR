# CLAR — Problem Statement, System Structure & Architecture Documentation

> **CLAR ("Think Before You Spend")** is a calm, deterministic pre-spending decision intelligence system that evaluates purchase intent *before* money leaves the user's account.

---

## 1. Problem Statement

### 1.1 The Core Problem: Hindsight Tools Cannot Prevent Impulse or Misaligned Spending

Most personal finance and budgeting applications are **retrospective**. They connect to bank accounts or SMS feeds, categorize transactions *after* a purchase has already cleared, and present end-of-month charts showing where money went. By the time a user notices a problem, the capital is already spent, savings timelines are already delayed, and the only emotional feedback available is post-purchase regret.

At the exact **moment of purchase intent** (for example, considering an unplanned ₹6,000 shopping item), individuals lack a fast, private, objective mirror that translates price into concrete personal consequences:

1. **Disconnection from Labor Time:** Price tags in rupees obscure how many hours or workdays of personal effort the purchase actually represents.
2. **Invisible Micro-Leak Compounding:** Small, frequent discretionary spends (food delivery, quick impulse buys) appear harmless individually yet compound into large annual outflows.
3. **Hidden Goal Erosion:** Users rarely calculate how a single discretionary purchase shifts the completion date of an active savings goal (such as a laptop, emergency fund, or tuition target).
4. **Inconsistent & Emotional Decision Advice:** AI chatbots or gamified finance apps often produce non-deterministic answers for the same inputs, or use guilt, streaks, and celebration banners that distort calm financial judgment.
5. **Privacy & Trust Friction:** Requiring bank credentials, UPI access, or automatic transaction scraping prevents privacy-conscious users from adopting pre-spend reflection tools.

### 1.2 The CLAR Solution

CLAR solves this pre-spend blind spot with a **zero-bank-access, deterministic decision engine** paired with **The Pause** user experience:

- **Pre-Spend Evaluation (`ALLOW` | `WARN` | `REFLECT`):** Given an amount, category, essential flag, and user financial context, CLAR computes a deterministic verdict with plain-English reasons.
- **Personal Time & Goal Translation:** Every check expresses cost in **hours and workdays of earnings**, **discretionary budget share**, and **months of active goal delay** (`before -> after (+delta)`).
- **Fault-Isolated Reference Alternatives:** Illustrative gold-gram equivalents and quarterly compounded Fixed Deposit (FD) projections (`1y`, `3y`, `5y`) provide tangible opportunity-cost context without ever influencing or failing the verdict.
- **Practice Without Pollution:** Users can explore "what-if" habit reductions and purchase delays in a dedicated **Practice** sandbox without writing to decision history or distorting monthly analytics.
- **Strict Non-Goals:** CLAR **never** connects to bank accounts, **never** initiates or blocks payments, **never** scrapes transactions, and **never** places an LLM in the verdict path.

---

## 2. System Architecture & Diagrams

### 2.1 High-Level Layered Architecture

```mermaid
flowchart TB
    subgraph Client["1. Presentation Layer"]
        UI1["Single-File Web UI<br/>(frontend/index.html — 11 Hash Routes / 12 Views)"]
        UI2["Next.js App Router UI<br/>(frontend/app/* — TypeScript + Tailwind + Playwright E2E)"]
    end

    subgraph API["2. FastAPI Gateway & Auth Layer (backend/main.py — 33 Paths / 37 Operations)"]
        Auth["Auth Router (/api/auth/*)<br/>PBKDF2 + HS256 JWT + Guest + Google OAuth (503 if unconfigured)"]
        Sim["Simulate Router (/api/simulate, /api/simulate/guest)"]
        Data["Decisions, Goals, Profile, Dashboard & Insights Routers"]
        BenchRouter["Benchmarks Router (/api/benchmarks/*)"]
        SandboxRouter["Sandbox Router (/api/sandbox/*)"]
    end

    subgraph Core["3. Pure Deterministic Domain & Benchmark Layer"]
        Engine["Decision Engine (backend/reasoning/engine.py)<br/>Zero I/O, Zero Clock, Zero Network<br/>5 Weighted Rules + Essential Cap"]
        Bench["Real-World Benchmark Providers (backend/benchmarks/*)<br/>gold-api.com | Calendarific | MFapi.in | Frankfurter | FD Data<br/>Decimal Math + Single-Flight Cache + Stale/Unavailable Fallback"]
    end

    subgraph DB["4. Persistence Layer (SQLAlchemy — SQLite / PostgreSQL)"]
        Tables["Tables: users | profiles | goals | decision_logs |<br/>decision_feedback | sandbox_scenarios | benchmark_cache"]
    end

    UI1 -->|"Same-origin HTTP + Bearer JWT"| API
    UI2 -->|"Next.js Rewrite /api/* + Bearer JWT"| API
    Auth --> Tables
    Sim --> Engine
    Sim -->|"Persists authenticated checks only"| Tables
    Data --> Tables
    SandboxRouter -->|"Isolated writes only"| Tables
    BenchRouter --> Bench
    Bench -->|"Read/Write TTL cache (fallback: memory)"| Tables
```

### 2.2 Pre-Spend Check & Outcome Sequence

```mermaid
sequenceDiagram
    actor User
    participant UI as Frontend (frontend/index.html)
    participant API as FastAPI (/api/simulate)
    participant Engine as Deterministic Engine (engine.py)
    participant DB as Database (decision_logs)

    User->>UI: Enter amount (e.g. ₹6,000), category ("shopping"), essential=false
    UI->>API: POST /api/simulate (Authorization: Bearer JWT)
    API->>DB: Load Profile & Active Goal for user_id
    API->>Engine: classify(EngineContext) — pure, zero I/O
    Engine-->>API: EngineResult(verdict, score, reasons, awareness, alignment, alternatives)
    API->>DB: INSERT decision_logs (verdict, score, amount, category, reasons)
    DB-->>API: decision_id
    API-->>UI: 200 OK {decision_id, verdict, sentence, awareness, alignment, alternatives, reasons}
    UI-->>User: Render AAA Result Card (Badge, Hours Ribbon, Goal Delay Bar, Gold/FD, Chips)
    User->>UI: Click outcome chip ("Skip it")
    UI->>API: POST /api/decisions/{decision_id}/outcome {"outcome": "skipped"}
    API->>DB: Update decision_logs / decision_feedback (scoped to user_id)
    API-->>UI: 200 OK
```

### 2.3 Deterministic Decision Engine Pipeline

```mermaid
flowchart LR
    Input["EngineContext<br/>(amount, category, is_essential,<br/>income, hourly, budget, small_spends, goal)"] --> Essential{"Essential Category<br/>or is_essential=true?"}

    subgraph Rules["5 Independent Deterministic Rules"]
        R1["1. Frequency & 30d Share<br/>(similar_last_30d vs monthly_income)"]
        R2["2. Micro-Leak Annualization<br/>(small_spend_total x 12)"]
        R3["3. Work Effort<br/>(amount / hourly_earnings)"]
        R4["4. Goal & Budget Alignment<br/>(budget share + goal delay months)"]
        R5["5. Reference Anchor<br/>(weight = 0.0: gold & FD context)"]
    end

    Input --> Rules
    Rules --> Score["Sum Deterministic Weights<br/>ALLOW (< 1.0) | WARN (>= 1.0) | REFLECT (>= 2.5)"]
    Score --> Essential
    Essential -->|"Yes (caps REFLECT -> WARN)"| CalmOut["Calm Essential Verdict<br/>(No scary wording)"]
    Essential -->|"No"| StdOut["Final Verdict + Plain Sentence + Reasons"]
```

### 2.4 Database Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| PROFILES : "has one"
    USERS ||--o{ GOALS : "defines"
    USERS ||--o{ DECISION_LOGS : "records"
    USERS ||--o{ DECISION_FEEDBACK : "logs outcomes"
    USERS ||--o{ SANDBOX_SCENARIOS : "saves practice"
    DECISION_LOGS ||--o{ DECISION_FEEDBACK : "receives"

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string name
        boolean is_guest
        string google_sub UK
        datetime created_at
    }
    PROFILES {
        uuid id PK
        uuid user_id FK
        float monthly_income
        float hourly_earnings
        bigint monthly_income_paise
        bigint discretionary_budget_paise
        bigint small_spend_total_paise
        string persona
    }
    GOALS {
        uuid id PK
        uuid user_id FK
        string title
        bigint target_amount_paise
        bigint saved_amount_paise
        bigint monthly_amount_paise
        boolean is_active
    }
    DECISION_LOGS {
        uuid id PK
        uuid user_id FK
        string verdict
        float score
        bigint amount_paise
        string category
        string outcome
        json reasons
        datetime created_at
    }
    DECISION_FEEDBACK {
        uuid id PK
        uuid decision_id FK
        uuid user_id FK
        string feedback_type
        datetime created_at
    }
    SANDBOX_SCENARIOS {
        uuid id PK
        uuid user_id FK
        string title
        json payload
        datetime created_at
    }
    BENCHMARK_CACHE {
        int id PK
        string source
        string key UK
        text value_json
        datetime fetched_at
        datetime expires_at
    }
```

---

## 3. Repository & Module Structure

```text
CLAR/
├── README.md                              # Project overview, quick start, 37-operation summary, limitations
├── COMPLETION_REPORT.txt                  # Build & verification summary report
├── TESTS.md                               # Verification instructions and test coverage notes
├── docker-compose.yml                     # Local multi-service container setup
├── render.yaml                            # Render deployment blueprint
├── .github/workflows/ci.yml               # CI pipeline workflow
├── backend/
│   ├── main.py                            # FastAPI entry point, CORS, startup init_db, GET / UI serving, 33 paths / 37 ops
│   ├── core/
│   │   ├── config.py                      # Pydantic settings (DATABASE_URL, JWT_SECRET_KEY, APP_ENV, etc.)
│   │   ├── dependencies.py                # Bearer JWT dependency & user extraction
│   │   ├── middleware.py                  # Request/auth middleware helpers
│   │   └── security.py                    # PBKDF2 password hashing, HS256 JWT (iss=clar, aud=clar-api), Google OAuth verifier
│   ├── db/
│   │   ├── base.py                        # Declarative SQLAlchemy Base
│   │   ├── models.py                      # ORM models (User, Profile, Goal, DecisionLog, DecisionFeedback, SandboxScenario)
│   │   ├── repository.py                  # User-scoped CRUD & persistence helpers
│   │   ├── session.py                     # Engine, SessionLocal, SQLite FK pragma, init_db()
│   │   └── migrations/                    # Alembic schema migrations
│   ├── reasoning/
│   │   ├── engine.py                      # Pure deterministic EngineContext, classify(), 11 categories, 5 essential categories
│   │   ├── decision.py / models.py        # Legacy/auxiliary reasoning data models
│   │   ├── reason_codes.py                # Standardized reason code definitions
│   │   └── rules/                         # Modular rule evaluators (frequency, micro_leak, work_effort, goal_check, trust_anchor)
│   ├── routers/
│   │   ├── auth.py                        # /api/auth/{register,login,guest,google,me,logout}
│   │   ├── simulate.py                    # /api/simulate, /api/simulate/guest
│   │   ├── decisions.py                   # /api/decisions, /{id}, /{id}/outcome, /export/csv
│   │   ├── dashboard.py                   # /api/dashboard/summary (uncapped totals)
│   │   ├── insights.py                    # /api/insights/monthly, /api/categories
│   │   ├── goals.py                       # /api/goals CRUD + /{id}/impact
│   │   ├── profile.py                     # /api/profile, /export, /delete (cascade delete)
│   │   ├── sandbox.py                     # /api/sandbox/{compute,save,list,delete}
│   │   └── benchmarks.py                  # /api/benchmarks/{gold,fd,time-cost,alternatives,festivals,currency,sources}
│   ├── schemas/
│   │   ├── api.py                         # Unified OpenAPI v1.0.0 request/response schemas (37 operations)
│   │   └── ...                            # Domain schema modules (common, decision, goals, intent, profile, user)
│   ├── benchmarks/
│   │   ├── cache.py                       # Shared PostgreSQL benchmark_cache + single-flight locking + memory fallback
│   │   ├── router.py                      # Extended benchmark endpoints (/gold, /fd, /festivals, /alternatives, /status)
│   │   ├── gold.py, fd.py, festivals.py   # Real-world benchmark calculators using Decimal arithmetic
│   │   ├── fd_rates.json                  # Reference FD rate config (null until verified)
│   │   └── providers/                     # External API adapters (gold_api.py, calendarific.py, mfapi.py, frankfurter.py)
│   └── tests/                             # Automated tests (test_engine.py, test_api.py, a1_edge_cases.py, etc.)
├── frontend/
│   ├── index.html                         # Self-contained single-file UI (11 hash routes / 12 views, "The Pause" design)
│   ├── app/                               # Next.js App Router pages (/check, /overview, /goals, /insights, /history, /sandbox, /settings)
│   ├── components/clar/                   # Reusable UI primitives (AmountInput, DecisionCard, TimeRibbon, ReasonList, etc.)
│   ├── contexts/SessionContext.tsx        # Client session, token, and profile state provider
│   ├── lib/                               # Typed API client, Indian currency/date formatters, OpenAPI types
│   └── e2e/                               # Playwright E2E, determinism, guest, accessibility, and visual regression specs
├── docs/
│   ├── PROBLEM_STATEMENT_AND_STRUCTURE.md # Detailed problem statement, architecture diagrams, and repo map (this file)
│   ├── architecture.md                    # System architecture overview & invariants
│   ├── api-contract.md                    # API endpoint reference
│   ├── decision-engine.md                 # Rule weights, thresholds, and determinism guarantees
│   ├── benchmark-sources.md               # External benchmark source attribution & caching policy
│   ├── deployment.md                      # Docker, Render, and Vercel deployment instructions
│   ├── security.md                        # Threat model, token rules, and privacy guarantees
│   └── GIT_HISTORY.md                     # Recorded repository branch, pull, merge, and commit log
└── scripts/
    ├── start_clar.py                      # Single-command launcher helper
    ├── journey_curl.sh                    # End-to-end API curl verification script
    └── journey_browser.md                 # Manual browser verification checklist
```

---

## 4. Core Architectural Guarantees

| Guarantee | Enforcement Mechanism | Verification |
| --- | --- | --- |
| **Determinism** | `backend/reasoning/engine.py` uses pure stdlib dataclasses with zero network, DB, or random/clock calls | `backend/tests/test_engine.py` |
| **User Data Isolation** | Every query on `DecisionLog`, `Goal`, `Profile`, and `SandboxScenario` filters by authenticated `user_id` | `backend/tests/test_api.py`, `backend/db/test_db_safety.py` |
| **Fault-Isolated Benchmarks** | `benchmark_cache` + `memory_fallback` returns `fresh`, `cached`, `stale`, or `unavailable`; `/api/simulate` never blocks on upstream APIs | Outage drill in `backend/benchmarks/` |
| **Guest & Practice Isolation** | `/api/simulate/guest` and `/api/sandbox/compute` / `#/practice` never write to `decision_logs` or affect `/api/dashboard/summary` | Playwright & API tests |
| **Full Privacy Lifecycle** | `GET /api/profile/export` + `GET /api/decisions/export/csv` export user data; `DELETE /api/profile/delete` cascade-deletes all user rows | Verified via API & UI Settings |
