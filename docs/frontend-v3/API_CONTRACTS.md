# CLAR v3 API Contracts (Gate 1 Verified)

**Purpose:** Authoritative field-level contract reference for Phase 2 frontend authors so no fields are invented, mistyped, or mis-handled.  
**Sources inspected (read-only):**
- Frontend proxy & client: [`frontend/next.config.mjs`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/next.config.mjs), [`frontend/lib/api/client.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/lib/api/client.ts), [`frontend/lib/types/openapi.d.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/lib/types/openapi.d.ts), [`frontend/app/local-auth/route.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/app/local-auth/route.ts), [`frontend/app/auth-config/route.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/app/auth-config/route.ts)
- Backend schemas & routers: [`backend/main.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/main.py), [`backend/schemas/api.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/schemas/api.py), [`backend/core/dates.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/core/dates.py), [`backend/reasoning/engine.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/reasoning/engine.py), [`backend/routers/simulate.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/simulate.py), [`backend/routers/goals.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/goals.py), [`backend/routers/decisions.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/decisions.py), [`backend/routers/insights.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/insights.py), [`backend/routers/sandbox.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/sandbox.py), [`backend/routers/benchmarks.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/benchmarks.py), [`backend/benchmarks/router.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/benchmarks/router.py)

---

## 0. Transport, Auth, & 422 Validation Shapes

- **Base URL:** `API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api'` ([`client.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/lib/api/client.ts#L4-L5)). Next.js rewrites `/api/:path*` → `${BACKEND_URL || 'http://127.0.0.1:8000'}/api/:path*` ([`next.config.mjs`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/next.config.mjs#L59-L64)).
- **Auth Header:** `Authorization: Bearer <token>` stored in `localStorage` key `clar_token`.
- **Timeouts & Retries (`clarFetch`):** GET/HEAD timeout `15_000 ms` with 2 retries (`500 ms`, `1500 ms` + jitter) on `502/503/504` or network abort; mutations timeout `20_000 ms` with 0 retries.
- **HTTP 422 Validation Shapes (two shapes exist in FastAPI):**
  1. **Pydantic / FastAPI `RequestValidationError`** (bad types, missing required fields, `gt=0`, invalid enum/date):
     ```json
     {
       "detail": [
         {
           "type": "greater_than",
           "loc": ["body", "amount"],
           "msg": "Input should be greater than 0",
           "input": -50,
           "ctx": { "gt": 0 }
         }
       ]
     }
     ```
     Note: `extractDetail()` in [`client.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/lib/api/client.ts#L411-L420) reads `detail[0].msg` if `detail` is an array.
  2. **Router `HTTPException(422)`** (invalid `YYYY-MM` month, invalid `YYYY-MM-DD`, `planned_date` out of range, `target_date` in past, conflicting `month` + `date_from`/`date_to`):
     ```json
     { "detail": "Invalid month format (YYYY-MM)" }
     ```
     `extractDetail()` returns the string directly.

---

## 1. Local Dev Auth & Runtime Config (`frontend/app/`)

### `POST /local-auth` ([`frontend/app/local-auth/route.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/app/local-auth/route.ts))
- **Availability:** Development only. Returns `404 { "detail": "Not found." }` when `NODE_ENV === 'production'` or `NEXT_PUBLIC_APP_ENV === 'production'`, and [`next.config.mjs`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/next.config.mjs#L91-L96) also rewrites `/local-auth` → `/_not-found` in production.
- **Purpose:** Deterministic passwordless local dev sign-in (computes `ClarDev#<sha256(email)[:16]>` and tries `POST /api/auth/login`, falling back to `POST /api/auth/register`).
- **Request JSON (optional):** `{ "email"?: string, "name"?: string }` (defaults: `"demo@clar.local"`, `"Demo User"`; email lowercased/trimmed max 120 chars; name trimmed max 80 chars).
- **Response `200` JSON:**
  ```json
  {
    "token": "<jwt>",
    "access_token": "<jwt>",
    "user_id": "<uuid>",
    "email": "demo@clar.local",
    "name": "Demo User"
  }
  ```
- **Errors:** `404` in production; `503 { "detail": "Backend API is unreachable on port 8000." }` if backend is down; forwards backend `4xx/5xx` otherwise.

### `GET /auth-config` ([`frontend/app/auth-config/route.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/app/auth-config/route.ts))
- **Purpose:** Runtime check for Google Sign-In configuration (`Cache-Control: no-store, max-age=0`).
- **Response `200` JSON:** `{ "googleClientId": string }` (empty string `""` when unconfigured, `"dummy"`, or placeholder).

---

## 2. Simulate & Categories (`/api/simulate/guest`, `/api/simulate`, `/api/categories`)

### `POST /api/simulate/guest` ([`backend/routers/simulate.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/simulate.py#L114-L135), [`backend/schemas/api.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/schemas/api.py#L51-L91))
- **Auth:** None (stateless; writes zero DB rows).
- **Amount Format:** Plain positive JSON number (`float > 0`, e.g. `6000`). Client-side shorthand (`"6k"`, `"1.5L"`, `"2cr"`) is parsed in UI via `parseIndianAmount` ([`frontend/lib/amount-parser.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/lib/amount-parser.ts)) into an integer rupee `number` (`1` to `10_000_000`) BEFORE calling the API. Never send strings like `"6k"` to the backend (causes 422 `float_parsing`).
- **Rate Limit:** **CONTRACT FINDING:** Currently **NO** rate limiter is active in [`backend/routers/simulate.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/simulate.py) (`reset_guest_rate_limiter` referenced by `backend/tests/test_agent1_features.py` is absent from the router). However, [`client.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/lib/api/client.ts#L469-L483) already handles HTTP `429` + `Retry-After` header calmly (`kind: 'rate_limit'`), so UI components must continue to render the 429 banner cleanly.
- **Request JSON (`GuestSimulateRequest`):**
  - `amount`: `number` (required, `> 0`)
  - `category`: `string` (required; normalized `.strip().lower()`, must be in `ALL_CATEGORIES`)
  - `is_essential`: `boolean` (default `false`)
  - `planned_date`: `string | null` (`YYYY-MM-DD`, optional; note: `simulate_guest` does NOT call `validate_planned_date`, whereas authenticated `/api/simulate` enforces `today (IST) <= planned_date <= today + 365d` -> 422)
  - `monthly_income`: `number | null` (`> 0`)
  - `hourly_earnings`: `number | null` (`> 0`)
  - `monthly_hours`: `number` (`> 0`, default `160.0`)
  - `discretionary_budget`: `number | null` (`>= 0`)
  - `essential_expenses`: `number | null` (`>= 0`)
  - `spends_per_day`: `number | null` (`>= 0`)
  - `small_spend_total`: `number | null` (`>= 0`)
  - `goal_title`: `string | null`
  - `goal_target`: `number | null` (`> 0`)
  - `goal_saved`: `number | null` (`>= 0`)
  - `goal_monthly`: `number | null` (`> 0`)
  - `similar_last_30d`: `number` (`>= 0`, default `0.0`)
  - `similar_count_30d`: `int` (`>= 0`, default `0`)
  - *Note:* `simulateGuest()` in [`client.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/lib/api/client.ts#L651-L666) pre-populates `is_essential: false, monthly_hours: 160, similar_last_30d: 0, similar_count_30d: 0`.
- **Response `200` JSON (`SimulateResponse`):**
  ```json
  {
    "decision_id": null,
    "verdict": "ALLOW | WARN | REFLECT",
    "score": 2.0,
    "sentence": "Pause and reconsider: ₹6,000.00 has a heavy impact on your numbers.",
    "reasons": ["..."],
    "awareness": {
      "amount": 6000.0,
      "hours": 30.0,
      "days_of_work": 3.8,
      "income_share": 0.19
    },
    "alignment": {
      "budget_share": null,
      "goal_title": "Emergency Fund",
      "goal_months_now": 8.0,
      "goal_months_with_purchase": 9.2,
      "goal_delay_months": 1.2
    },
    "alternatives": {
      "gold": {
        "grams": 0.6,
        "freshness": "illustrative",
        "source": "illustrative (default ₹10,000/g)"
      },
      "fd": {
        "1y": { "rate": 0.065, "maturity": 6399.6 },
        "3y": { "rate": 0.065, "maturity": 7280.45 },
        "5y": { "rate": 0.065, "maturity": 8282.52 },
        "freshness": "illustrative",
        "source": "illustrative (6.5% p.a. quarterly)"
      }
    }
  }
  ```
  **IMPORTANT TYPE DRIFT IN `client.ts`:**
  1. In [`engine.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/reasoning/engine.py#L353-L358), `awareness.hours`, `awareness.days_of_work`, and `awareness.income_share` are `null` when income/hourly inputs are omitted. [`client.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/lib/api/client.ts#L63-L68) types them as `number` (not `number | null`). Always null-check them in UI!
  2. `alternatives.gold.inr_per_gram` is NOT returned by `/api/simulate` or `/api/simulate/guest` (only `grams`, `freshness`, `source`).

### `GET /api/categories` ([`backend/routers/simulate.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/simulate.py#L138-L140))
- **Auth:** None.
- **Response `200` JSON (`string[]`):**
  `["food", "shopping", "travel", "entertainment", "utilities", "transport", "health", "other", "rent", "groceries", "education"]`
- **Essential categories (`ESSENTIAL_CATEGORIES`):** `{"rent", "utilities", "health", "groceries", "education"}` (5 of 11).

---

## 3. Goals (`/api/goals`)

All endpoints require `Authorization: Bearer <token>`. Source: [`backend/routers/goals.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/goals.py). Invalid UUID path params return `404 { "detail": "Goal not found" }`.

- **`GET /api/goals`** → `GoalResponse[]` (ordered `created_at DESC`)
- **`POST /api/goals`**
  - Request (`GoalCreateRequest`): `{ title: string (1..200), target_amount: number (>0), saved_amount?: number (>=0, default 0), monthly_contribution?: number (>=0, default 0), is_active?: boolean (default true), target_date?: "YYYY-MM-DD" | null }`
  - Validation: `target_date < today (IST)` → `422 { "detail": "Target date cannot be in the past." }`. If `is_active: true`, deactivates all other goals for the user.
  - Response (`GoalResponse`): `{ id, title, target_amount, saved_amount, monthly_contribution, is_active, created_at, target_date }`
- **`PUT /api/goals/{goal_id}`**
  - Request (`GoalUpdateRequest`): all fields optional (`title`, `target_amount`, `saved_amount`, `monthly_contribution`, `is_active`, `target_date`). Passing `target_date: null` clears it (`model_fields_set`).
  - Response: `GoalResponse`.
- **`DELETE /api/goals/{goal_id}`** → `{ "ok": true, "deleted_id": "<uuid>" }`.
- **`GET /api/goals/{goal_id}/impact`**
  - **Query/Body:** None (takes NO `amount` query parameter; computes impact across the user's latest 10 non-essential decisions in `DecisionLog`).
  - Response (`GoalImpactResponse`):
    ```json
    {
      "goal_id": "<uuid>",
      "goal_title": "Emergency Fund",
      "months_now": 8.0,
      "months_if_all_funded_from_goal": 9.2,
      "decisions_considered": 3
    }
    ```
    (`months_now` and `months_if_all_funded_from_goal` are `null` if `target_amount <= 0` or `monthly_contribution <= 0`).
  - *Note for `/goals` Impact Explorer slider (Spec 8.7):* Backend `/goals/{id}/impact` has no amount parameter; if a slider explores hypothetical amounts locally or via `/api/simulate/guest`, label clearly and never invent backend fields.

---

## 4. History / Decisions (`/api/decisions` — UI route `/history`)

All endpoints require `Authorization: Bearer <token>`. Source: [`backend/routers/decisions.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/decisions.py). Invalid UUID returns `404 { "detail": "Decision not found" }`.

- **`GET /api/decisions`**
  - Query params: `month` (`YYYY-MM`), `date_from` (`YYYY-MM-DD`), `date_to` (`YYYY-MM-DD`), `verdict` (`ALLOW|WARN|REFLECT`), `category`, `limit` (`int`, default `20`, `1..200`), `offset` (`int`, default `0`, `>=0`).
  - 422 rules: combining `month` with `date_from`/`date_to` → `422 { "detail": "Use either a month or a date range." }`; partial range → `422 { "detail": "Provide both date_from and date_to (YYYY-MM-DD)." }`; `date_from > date_to` → `422`; invalid `month` → `422 { "detail": "Invalid month format (YYYY-MM)" }`.
  - Response (`DecisionsListResponse`):
    ```json
    {
      "total": 25,
      "items": [
        {
          "id": "<uuid>",
          "amount": 6000.0,
          "category": "shopping",
          "verdict": "REFLECT",
          "reasons": ["..."],
          "created_at": "2026-12-07T10:00:00+00:00",
          "outcome": "skipped | delayed | purchased | undecided | null",
          "planned_date": "2026-12-20"
        }
      ],
      "outcome_map": { "<uuid>": "skipped" }
    }
    ```
    **Rule:** Always display `response.total` (the uncapped DB count matching filters), NEVER `response.items.length`.
- **`GET /api/decisions/{decision_id}`** → `DecisionItemResponse`.
- **`POST /api/decisions/{decision_id}/outcome`**
  - Request (`OutcomeRequest`): `{ "outcome": "purchased" | "delayed" | "skipped" | "undecided" }`
  - Response (`OutcomeResponse`): `{ "decision_id": "<uuid>", "outcome": "..." }`
- **`GET /api/decisions/export/csv`**
  - Same filter query params as `GET /api/decisions` (no `limit`/`offset`).
  - Response: `text/csv` (`Content-Disposition: attachment; filename=clar-decisions.csv`), columns: `id,amount,category,verdict,outcome,reasons,created_at,planned_date` (`outcome` defaults to `"undecided"`, `reasons` joined by `" | "`).
- **`DELETE /api/decisions/{decision_id}`** → `{ "ok": true, "deleted_id": "<uuid>" }`.

---

## 5. Insights (`/api/insights/monthly` — UI route `/insights`)

Requires `Authorization: Bearer <token>`. Source: [`backend/routers/insights.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/insights.py).

- **`GET /api/insights/monthly`**
  - Query params: `month` (`YYYY-MM`, defaults to current UTC month if omitted and no date range), `date_from` (`YYYY-MM-DD`), `date_to` (`YYYY-MM-DD`). Same 422 rules as `/api/decisions` (invalid `month` → `422 { "detail": "month must be in YYYY-MM format with month 01-12" }`).
  - Response (`MonthlyInsightsResponse`):
    ```json
    {
      "month": "2026-12",
      "total": 4,
      "verdict_counts": { "ALLOW": 2, "WARN": 1, "REFLECT": 1 },
      "pause_rate": 0.5,
      "by_category": {
        "shopping": { "count": 2, "amount": 7500.0 }
      },
      "amount_total": 9000.0,
      "date_from": null,
      "date_to": null
    }
    ```
    Note: `pause_rate` = `(outcomes in ["skipped", "delayed"]) / total` rounded to 4 decimals (`0.0` when `total == 0`).

---

## 6. Sandbox / Practice (`/api/sandbox`)

Source: [`backend/routers/sandbox.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/sandbox.py).

- **`POST /api/sandbox/compute`** (No auth required, stateless)
  - Request (`SandboxComputeRequest`, `extra="allow"`):
    - `kind`: `"reduce_spends" | "cancel_subscription" | "delay_purchase" | "save_more"` (default `"delay_purchase"`)
    - `amount`: `number` (`>= 0`, default `0.0`)
    - `category`: `string` (default `"other"`, not restricted to `ALL_CATEGORIES`)
    - `monthly_income`: `number` (`>= 0`, default `0.0`)
    - `monthly_saving`: `number` (`>= 0`, default `0.0`)
  - Response (`SandboxComputeResponse`):
    ```json
    {
      "kind": "delay_purchase",
      "inputs": { "kind": "delay_purchase", "amount": 2500.0, "category": "other", "monthly_income": 0.0, "monthly_saving": 0.0 },
      "projections": {
        "1m": { "saved": 2500.0 },
        "3m": { "saved": 7500.0 },
        "6m": { "saved": 15000.0 },
        "12m": { "saved": 30000.0 }
      }
    }
    ```
    Note: backend computes `base = max(amount, monthly_saving)` and multiplies by `1, 3, 6, 12`.
- **`POST /api/sandbox/save`** (Auth required)
  - Request (`SandboxSaveRequest`, `extra="allow"`): `{ name?: string (1..128, default "Sandbox Scenario"), kind?: string, amount?: number (>=0), category?: string, inputs?: object | null, projections?: object | null }`
  - Response (`SandboxItemResponse`): `{ id, name, kind, amount, category, inputs, projections, created_at }`.
- **`GET /api/sandbox`** (Auth required) → `SandboxItemResponse[]` (`created_at DESC`).
- **`DELETE /api/sandbox/{scenario_id}`** (Auth required) → `{ "ok": true, "deleted_id": "<uuid>" }` (`404` on bad/missing UUID).

---

## 7. Benchmarks (`/api/benchmarks/*`)

**CRITICAL ARCHITECTURE NOTE:** Two benchmark router modules exist in `backend/`:
1. **LIVE / MOUNTED:** [`backend/routers/benchmarks.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/routers/benchmarks.py) is mounted by [`backend/main.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/main.py#L62) and matches [`client.ts`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/lib/api/client.ts#L962-L1031) & `openapi.d.ts`.
2. **UNMOUNTED:** [`backend/benchmarks/router.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/backend/benchmarks/router.py) (which defines `GET /api/benchmarks`, `GET /api/benchmarks/status`, `POST /api/benchmarks/time-cost`, `cache_state`) is **NOT** mounted in `backend/main.py`. **Do NOT call `/api/benchmarks`, `/api/benchmarks/status`, or `POST /api/benchmarks/time-cost` from the frontend.**

Mounted endpoints (all `GET`, no auth required):

| Endpoint | Query Params | Response `200` Fields |
| :--- | :--- | :--- |
| `GET /api/benchmarks/gold` | `amount?: number` (`> 0`, default `10000`) | `{ amount, grams, inr_per_gram, source, freshness }` |
| `GET /api/benchmarks/fd` | `amount?: number` (`> 0`, default `10000`), `years?: int` (`1..20`, default `1`) | `{ amount, years, rate, maturity, source, freshness }` |
| `GET /api/benchmarks/time-cost` | `amount: number` (**required**, `> 0`), `hourly?: number` (`> 0`), `hourly_income?: number` (`> 0`), `monthly_income?: number` (`> 0`) | `{ amount, hourly, hours, days_of_work, income_share: number \| null, source, freshness }` |
| `GET /api/benchmarks/alternatives` | `amount: number` (**required**, `> 0`) | `{ amount, gold: { grams, inr_per_gram, source, freshness }, fd: { "1y": { rate, maturity }, "3y": { rate, maturity }, "5y": { rate, maturity }, source, freshness }, source, freshness }` |
| `GET /api/benchmarks/festivals` | none | `{ country: "IN", festivals: [{ name, month, note }], source, freshness }` |
| `GET /api/benchmarks/currency` | `amount?: number` (`> 0`, default `1000`) | `{ base: "INR", target: "USD", rate, amount_inr, amount_usd, source, freshness }` |
| `GET /api/benchmarks/sources` | none | `{ sources: [{ benchmark, value, source, freshness }], source, freshness }` |
