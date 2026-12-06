# CLAR Benchmark Sources & Caching

Every benchmark endpoint returns a unified response envelope:

```json
{
  "value": "...",
  "unit": "...",
  "source": "...",
  "source_url": "...",
  "fetched_at": "2026-12-06T00:00:00Z",
  "cache_state": "fresh | cached | stale | unavailable"
}
```

A dead or unconfigured external provider **never** breaks the core `ALLOW` / `WARN` / `REFLECT` decision.

## Providers

| Benchmark | Provider / Module | Auth / Key | Free-Tier Quota | Cache TTL | Attribution / Notes |
|---|---|---|---|---|---|
| **Gold Spot (INR/g)** | `gold-api.com` (`XAU/INR` / `31.1034768`) (`providers/gold_api.py`) | None required | Public endpoint | **1 hour** (`3600s`) | `"Source: gold-api.com spot price; jewellery shop prices differ."` |
| **Fixed Deposit (FD)** | Local reference config (`fd_rates.json`, `fd.py`) | None required | Local file | N/A (config) | Quarterly compounding illustration; returns `unavailable` if rate not verified. |
| **Mutual Fund NAV** | `mfapi.in` (`providers/mfapi.py`) | None required | Public endpoint (behind `ENABLE_MFAPI_BENCHMARK`) | **24 hours** (`86400s`) | Default scheme `119551`; `Decimal` parsing. |
| **USD/INR FX Rate** | `frankfurter.app` (`providers/frankfurter.py`) | None required | Public endpoint (behind `ENABLE_FRANKFURTER_BENCHMARK`) | **24 hours** (`86400s`) | `Decimal` parsing. |
| **India Public Holidays** | `calendarific.com` (`providers/calendarific.py`) | `CALENDARIFIC_API_KEY` | **500 calls/month** | **7 days** (`604800s`) | Key-safe logging: never logs query params or `api_key`. |
| **Work-Hours Time Cost** | Deterministic (`time_cost.py`) | None required | Local compute | N/A | `amount / hourly_income` (`hourly_income > 0`). |

## Cache Architecture (`backend/benchmarks/cache.py`)

- **Primary store:** PostgreSQL `benchmark_cache` table.
- **Fallback:** Thread-safe in-memory `_MEMORY_CACHE` if the database is unreachable.
- **Per-key locking:** Prevents cache stampedes under concurrent requests.
