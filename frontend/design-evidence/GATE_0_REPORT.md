# GATE 0 - status: PASS (Reconnaissance — zero code edits)

Branch: `frontend-liquid` (branched from `HEAD` `30d21fe` with dirty tree untouched).  
Date: 2026-12-07

## 1. Routes & Serving Evidence (Gate 0a & 0b)

- `GET /` on `:8000` (`python -m uvicorn backend.main:app --port 8000`): status `200`, `has_nextjs_markers=False`, title `"CLAR — Pause before you pay"`, `bytes=150470` → serves **v1 single-file** (`frontend/index.html`) per `backend/main.py:73-78`.
- `GET /` on `:3000` (`next start -p 3000`): status `200`, `has_nextjs_markers=True`, title `"CLAR — See what a purchase really costs before you pay"`, `bytes=95661` → serves the **Next.js App Router UI**. (When `scripts/start_clar.py` runs, Next.js occupies `:8000` proxying API requests to internal `:8080`.)

### Master Route Checklist (19 routes in `frontend/app/`)
| Route | Type | Purpose / Auth State |
| --- | --- | --- |
| `/` | Page (Static) | Landing hero, interactive time preview, showcase showcase |
| `/app` | Page (Static redirect) | Redirects to `/check` |
| `/auth-config` | Route Handler (`GET`) | Runtime `{ googleClientId }` (`Cache-Control: no-store`) |
| `/check` | Page (Static + Suspense) | Core spend check form, verdict result, guest & signed-in |
| `/dashboard` | Page (Static redirect) | Redirects to `/overview` |
| `/data-sources` | Page (Static) | Benchmark source & freshness audit |
| `/design-system` | Page (Dev-only, `notFound()` in prod) | Component & palette specimen |
| `/goals` | Page (Static) | Savings goals CRUD + delay impact |
| `/history` | Page (Static + Suspense) | Decision log filters, outcome picker, CSV export, delete |
| `/icon.svg` | Static asset route | CLAR SVG icon |
| `/insights` | Page (Static + Suspense) | Monthly insights KPIs, `MonthStepper`, Recharts bars |
| `/local-auth` | Route Handler (`POST`) | Dev-only one-click auth (`404` in production) |
| `/login` | Page (Static + Suspense) | Google Sign-In, Email Sign-In/Register, Guest, Dev quick login |
| `/onboarding` | Page (Static) | 3-step income/budget/persona wizard |
| `/overview` | Page (Static) | Signed-in KPIs, charts, active goal, recent checks |
| `/robots.txt` | Metadata route (`robots.ts`) | Crawler directives |
| `/sandbox` | Page (Static) | Practice habit sliders + zero-write `/simulate/guest` check |
| `/settings` | Page (Static) | Appearance (light/dark, 3 palettes, pointer ring), profile defaults, JSON export, account delete |
| `/_not-found` / `error.tsx` | System boundaries | Global error boundary (`error.tsx`) + 404 (`not-found.tsx`) |

## 2. Inventory & Baseline Commands (Gate 0c & 0d)

- **Components (`frontend/components/clar/`):** 30 files (`amount-input`, `banner`, `benchmark-panel`, `bottom-bar`, `category-tiles`, `chart-frame`, `coin-tower`, `decision-card`, `empty-illustration`, `empty-state`, `error-display`, `error-state`, `hero-3d`, `hero-poster`, `hero-scene`, `index`, `intent-form`, `landing-preview`, `landing-showcase`, `loader`, `month-stepper`, `navbar`, `outcome-picker`, `pause-cursor`, `persona-toggle`, `progress-bar`, `reason-list`, `reason-modal`, `route-progress`, `skeleton`, `source-note`, `stat-line`, `stat-tile`, `ticker`, `time-ribbon`, `top-bar`, `verdict-badge`, `verdict-orb`) + `ExpenseVsSavingChart`, `SimpleBarGraph`, `Atmosphere`, `PageShell`, and Radix/shadcn primitives under `components/ui/`.
- **Tokens & Fonts:** `frontend/app/globals.css` defines 3 palettes (`indigo-night`, `ocean-ink`, `violet-dusk`) in Light/Dark, switched via `PaletteProvider` (`localStorage` key `clar_palette`) + `next-themes`. Fonts via `next/font/google`: `Bricolage_Grotesque`, `Manrope`, `Inter`. Motion via `motion/react` (`frontend/lib/motion.ts`) + pointer ring (`PauseCursor`) + tilt (`useTilt`).
- **Baseline Command Results (exact):**
  - `npx tsc --noEmit`: exit `0` (0 errors)
  - `npm run build`: exit `0` (19 routes compiled cleanly)
  - `node scripts/contrast.mjs`: exit `0` (`CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (84 pairs)`) — *note: not yet wired into `package.json`, misses `--control-border`, `--focus-ring`, chart series, and gold tokens per Addendum V1.*
  - `pytest backend/tests/test_engine.py backend/tests/test_api.py -v`: exit `0` (`60 passed, 6 warnings in 143.56s`)
  - `pytest backend/tests/test_agent1_features.py --collect-only -q`: exit `2`/`1` collection error (`ImportError: cannot import name 'reset_guest_rate_limiter' from 'backend.routers.simulate'`)
  - `npx playwright test e2e/a4_ e2e/a5_ e2e/v2_gates.spec.ts`: exit `0` (`20 passed (2.6m)` — all 15 A4/A5 tests + 5 `v2_gates.spec.ts` specs including `/auth-config`, palette/mode axe scans showing `total=0, critical=0, serious=0`).
- **Evidence Files (`2e`):** `168` before-gallery screenshots saved under `frontend/design-evidence/before/` (`1440`, `768`, `390`, `360` widths × `light`/`dark`, signed-out + signed-in seeded).

## 3. Defects Reproduced & Root Causes (Gate 0f)

| Defect | Evidence / Repro | Root Cause (`file:line`) | Backend Patch? |
| --- | --- | --- | --- |
| **P0-1 Wrong percentage** | Live check `₹500` vs `₹15,000` budget output: `0% of flexible budget` | 1) `backend/reasoning/engine.py:360` uses `round(budget_share, 1)` (`500/15000 = 0.0333 -> 0.0`); `:357` uses `round(income_share, 2)`. 2) `frontend/lib/format.ts:263-266` (`formatPercent`) uses `toFixed(0)` rounding `<0.5%` to `0%`. 3) `decision-card.tsx:109-112,282` displays `formatPercent(budgetSharePct, 0)`. | Proposed `engine.py` patch below (not applied per H2). Frontend `/check` can also compute exact `amount / discretionary_budget` when available locally + shared `formatPct`. |
| **P0-2 Dark-mode contrast** | Inspected `signedin-settings-1440-dark.png` + `scripts/contrast.mjs` | `package.json` lacks `"check:contrast"`; `scripts/contrast.mjs` omits `--control-border`, `--focus-ring`, `sunken`, chart series, gold text (`#E8B923` / `#8A6200`); `settings/page.tsx:324,351,514` uses `bg-card/70` + `border-input`. | Frontend-only |
| **P1-1 Mobile guest banner** | Visually confirmed in `signedout-check-390-light.png` & `360`: narrow 1–2 word wrapped text beside `[Sign in]` & `[Practice]` | `banner.tsx:65-93` uses `flex items-start justify-between gap-3` without mobile column stacking (`flex-col sm:flex-row`). `check/page.tsx:376-393` uses `"Sign in"` instead of `"Sign in to save checks"` + secondary link. | Frontend-only |
| **P1-2 Mobile bottom nav clipping** | Visually confirmed in `signedout-check-390-light.png` (`Ch...`) & `360` (`C...`) | `bottom-bar.tsx:32` mixes `.btn-primary` (`globals.css:441` `padding: 0 20px`) with `px-1`, squeezing `<span className="truncate">` inside the 5-col grid. | Frontend-only |
| **P1-3 Signed-out dead ends + nav order** | Verified in `overview/page.tsx:252-271`, `goals/page.tsx`, `insights/page.tsx`, `top-bar.tsx:34-47` | Signed-out `/overview`, `/goals`, `/insights` render wall cards instead of `SAMPLE` component previews; guest nav puts `Overview` before `Check` & `Practice` with no lock indicators (`needs sign-in`). | Frontend-only |
| **P1-4 Google sign-in loading / hierarchy** | Verified in `login/page.tsx:144-152,278-306` | Timeout is `6000ms` (not `4s`) and Google path sits visually primary above Email even before readiness / on failure. | Frontend-only |
| **P2-1 Result hierarchy** | `decision-card.tsx:171-422` | Renders verdict header (without single strongest reason or primary action) → time → goal → alternatives → `ReasonList` (`defaultOpen=true` on WARN/REFLECT instead of collapsed by default). | Frontend-only |
| **P2-2 Input form split** | `intent-form.tsx:347-478` | Required & optional fields sit together in one grid instead of Required vs collapsible Optional. | Frontend-only |
| **P2-3 Label clarity** | `intent-form.tsx:473`, `persona-toggle.tsx:23` | `"Save numbers"` & `"Perspective"` ambiguous. Rename to `"Save to my account"` (when signed in) / `"Use for this check"` / `"Save in this browser"`, and `"Wording style"`. | Frontend-only |
| **P2-4 Essential switch auto-on & badge feel** | `intent-form.tsx:312-342`, `category-tiles.tsx:95` | Selecting an essential category doesn't auto-toggle Essential switch; redundant `Essential` pills inside tiles. | Frontend-only |
| **P2-5 Categories grouping** | `category-tiles.tsx:81-110` | Renders flat list instead of `Everyday`, `Lifestyle`, `Travel`, `Essentials` groups derived from `GET /api/categories`. | Frontend-only |
| **P2-6 Shorthand hint & landing example** | `amount-input.tsx:196-200`, `app/page.tsx:53-55` | No resting `"Try 500, 6k or 1.5l"` hint before typing shorthand; landing lacks explicit `"₹2,500 = 10 work hours at ₹250/hour"` example line. | Frontend-only |
| **P2-7 Alternatives ordering** | `decision-card.tsx:324-382` | Only Gold + FD shown; personal alternatives (goal time, emergency buffer, bill coverage when inputs exist) missing. | Frontend-only |
| **P2-8 Inline goal creation** | `decision-card.tsx:312-320` | Links away to `/goals` instead of inline goal creation (API `POST /api/goals` signed-in; local draft + prompt for guest). | Frontend-only |
| **P2-9 Data Sources** | `data-sources/page.tsx:53-70` | Refresh button lacks explanation + last-updated timestamp. | Frontend-only (backend `/api/benchmarks/sources` serves static packaged defaults) |
| **P2-10 Accessibility gaps** | `decision-card.tsx:88`, `settings/page.tsx:316-368` | Focus moves to `h2`, but no dedicated polite `aria-live` result announcement summary; Settings selected cards lack non-colour check marks. | Frontend-only |
| **P2-11 Practice mode** | `sandbox/page.tsx:55-112,292-366` | Missing `"Apply this saving to a goal"`, `"Save this experiment"`, assumptions drawer, and `"Example, editable"` labels on assumptions. | Frontend-only |

## 4. Unknowns Audit (Gate 0g)

- **Amount limits & 422 shape:** Backend (`backend/schemas/api.py:51,65`) requires `amount > 0` with no upper bound; Pydantic returns `422 {"detail": [{"type": ..., "loc": [...], "msg": ..., "input": ...}]}`. Frontend (`amount-input.tsx`, `intent-form.tsx:26-29`) enforces `₹1` to `₹1,00,00,000`.
- **Guest rate limit:** `backend/routers/simulate.py:111-132` currently has NO in-code rate limiter (`reset_guest_rate_limiter` was removed cleanly from runtime code; `test_agent1_features.py` still imports it and fails collection). Frontend still keeps clean `429` error handling (`api/client.ts`).
- **Persona effect on score:** `backend/reasoning/engine.py:40-58, 286-387, 416-417` confirms `persona` NEVER changes score or verdict (`evaluate_intent` note: *"Persona multiplier removed on 2026-12-06"*). UI `"Wording style — rules and verdicts stay identical"` claim is truthful.
- **Guest upgrade to account:** `backend/routers/auth.py:79-90` creates isolated `is_guest=True` UUID rows (`guest_<hex>@guest.clar.local`); no backend merge/upgrade endpoint exists to migrate guest checks into a registered email/Google account (`/simulate/guest` writes 0 DB rows).
- **UTC vs IST month boundaries:** `backend/routers/insights.py:16-38` and `backend/routers/decisions.py:32-45` filter using `[YYYY-MM-01T00:00:00Z, next_month-01T00:00:00Z)`. Decisions between `00:00` and `05:29 IST` on the 1st fall into the previous UTC month (report-only; backend unchanged).
- **`reasons[]` shape:** Internal `Reason` (`engine.py:33-37`) has `rule_id`, `weight`, `sentence`, but `SimulateResponse.reasons` (`schemas/api.py:85`, `simulate.py:42`) serializes only `List[str]` sentences—no `weight` or `priority` field exists in API JSON. Strongest-reason selection in UI must derive deterministically from `reasons[]` + `awareness`/`alignment` fields.

## 5. Proposed Frozen-File Patch (Reported, NOT Applied per H2)

```diff
--- a/backend/reasoning/engine.py
+++ b/backend/reasoning/engine.py
@@ -354,10 +354,10 @@ def classify(ctx: EngineContext) -> EngineResult:
     awareness = {
         "amount": round(ctx.amount, 2),
         "hours": round(hours, 1) if hours is not None else None,
         "days_of_work": round(hours / 8.0, 1) if hours is not None else None,
-        "income_share": round(income_share, 2) if income_share is not None else None,
+        "income_share": round(income_share, 4) if income_share is not None else None,
     }
     alignment = {
-        "budget_share": round(budget_share, 1) if budget_share is not None else None,
+        "budget_share": round(budget_share, 4) if budget_share is not None else None,
         "goal_title": ctx.goal_title,
```

## Next Gate
Gate 1: Fix P0-1, P0-2, P1-1, P1-2, P1-3, P1-4 cleanly (with unit/e2e tests & full `check:contrast` script) WITHOUT full visual redesign yet.
