# CLAR API Contract

Generated from the live FastAPI OpenAPI specification (`backend.main.app.openapi()`, **38 path items**).

- **Authentication:** `Authorization: Bearer <clar_jwt>` (HS256, `iss="clar"`, `aud="clar-api"`).
- **Same-origin proxy:** In production, the frontend calls `/api/*`, which Next.js rewrites to `${BACKEND_URL}/api/*`.

## Endpoints

| Method | Path | Auth | Tags | Summary |
|---|---|---|---|---|
| `GET` | `/health` | Public | System | Health Check |
| `GET` | `/healthz` | Public | System | Healthz (verifies DB `SELECT 1`) |
| `POST` | `/api/auth/google` | Public | Auth | Google Login (ID token -> CLAR JWT) |
| `POST` | `/api/auth/login` | Public | Auth | Login (dev JWT in non-prod; Google token in prod) |
| `GET` | `/api/auth/me` | Bearer | Auth | Get Me |
| `POST` | `/api/simulate` | Bearer | Simulation | Simulate Spend (persists `DecisionLog`) |
| `POST` | `/api/simulate/guest` | Public | Insights, Simulation | Simulate Guest (stateless, no DB write) |
| `GET` | `/api/decisions` | Bearer | Decisions | List Decisions |
| `GET` | `/api/decisions/` | Bearer | Decisions | List Decisions (trailing-slash alias) |
| `GET` | `/api/decisions/export` | Bearer | Decisions | Export Decisions CSV |
| `POST` | `/api/decisions/{decision_id}/feedback` | Bearer | Insights, Feedback | Record Decision Feedback |
| `GET` | `/api/dashboard/summary` | Bearer | Dashboard | Dashboard Summary |
| `GET` | `/api/insights/monthly` | Bearer | Insights | Monthly Insights |
| `GET` | `/api/categories` | Public | Insights | List Categories |
| `GET` | `/api/goals` | Bearer | Insights, Goals | List User Goals |
| `GET` | `/api/goals/` | Bearer | Insights, Goals | List User Goals (trailing-slash alias) |
| `POST` | `/api/goals` | Bearer | Insights, Goals | Create User Goal |
| `POST` | `/api/goals/` | Bearer | Insights, Goals | Create User Goal (trailing-slash alias) |
| `PATCH` | `/api/goals/{goal_id}` | Bearer | Insights, Goals | Patch User Goal |
| `GET` | `/api/profile` | Bearer | Insights, Profile | Read Profile |
| `GET` | `/api/profile/` | Bearer | Insights, Profile | Read Profile (trailing-slash alias) |
| `PATCH` | `/api/profile` | Bearer | Insights, Profile | Update User Profile |
| `PATCH` | `/api/profile/` | Bearer | Insights, Profile | Update User Profile (trailing-slash alias) |
| `GET` | `/api/me/export` | Bearer | Insights, Account | Export My Data |
| `DELETE` | `/api/me` | Bearer | Insights, Account | Delete My Account |
| `DELETE` | `/api/me/` | Bearer | Insights, Account | Delete My Account (trailing-slash alias) |
| `GET` | `/api/sandbox/ledger` | Bearer | Sandbox | Sandbox Ledger |
| `POST` | `/api/sandbox/simulate` | Bearer | Sandbox | Sandbox Simulation |
| `GET` | `/api/benchmarks` | Public | Benchmarks | Get Benchmarks (also mounted at `/benchmarks`) |
| `GET` | `/api/benchmarks/status` | Public | Benchmarks | Get Benchmarks Status (also at `/benchmarks/status`) |
| `GET` | `/api/benchmarks/gold` | Public | Benchmarks | Get Gold Endpoint (also at `/benchmarks/gold`) |
| `GET` | `/api/benchmarks/fd` | Public | Benchmarks | Get Fd Endpoint (also at `/benchmarks/fd`) |
| `GET` | `/api/benchmarks/festivals` | Public | Benchmarks | Get Festivals Endpoint (also at `/benchmarks/festivals`) |
| `GET` | `/api/benchmarks/alternatives` | Public | Benchmarks | Get Alternatives Endpoint (also at `/benchmarks/alternatives`) |
| `POST` | `/api/benchmarks/time-cost` | Public | Benchmarks | Post Time Cost (also at `/benchmarks/time-cost`) |
