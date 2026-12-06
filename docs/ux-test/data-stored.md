# Data Stored by CLAR Frontend & Account

## Account Data (Backend PostgreSQL / SQLite via FastAPI)

When signed in via email/password or Google ID token:
- **Profile defaults**: monthly take-home income, hourly earnings, discretionary budget, essential monthly expenses, typical spends per day, small-spend monthly total, chosen wording perspective (`aspirant` | `senior` | `family`).
- **Savings goals**: title, target amount (`₹`), saved amount (`₹`), monthly contribution (`₹`), active flag.
- **Decision checks**: check amount, category, essential flag, verdict (`ALLOW` | `WARN` | `REFLECT`), engine rule reasons, and user outcome (`skipped` | `delayed` | `purchased` | `undecided`).
- **Practice scenarios**: saved slider scenarios inside `/sandbox` (explicitly isolated from decision checks).

## Browser Storage (Client-Side Only)

- `localStorage["clar_token"]`: short-lived bearer auth token (never committed, cleared on logout or 401 expiry).
- `localStorage["clar_palette"]`: UI palette choice (`indigo-night` | `ocean-ink` | `violet-dusk`).
- `localStorage["theme"]`: light / dark / system mode.
- `localStorage["clar_cursor"]` / `clar_cursor_effects`: desktop pointer ring toggle.
- `sessionStorage["clar_check_draft"]`: temporary unsent `/check` amount/category draft preserved across 401 session expiration, cleared on explicit Sign Out.
- **In-memory diagnostics buffer** (`getDiagnosticsBuffer()`): keeps only the last 5 failed API metadata events (method, URL path, HTTP status, error kind, latency, timestamp). Zero amounts, emails, passwords, or tokens are recorded.

CLAR never asks for bank credentials, UPI PINs, card numbers, or transaction feeds.
