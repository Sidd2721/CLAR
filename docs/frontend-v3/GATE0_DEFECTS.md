# CLAR Frontend v3 — Gate 0 Reconnaissance & Baseline Defects

Recorded on branch `frontend-v3-liquid` prior to any v3 UI/CSS changes. Every finding below is backed by direct file inspection, command output, or captured screenshots in `docs/frontend-v3/before/`.

---

## 1. Gate 0 Verification Summary

### 1.1 `GET /` Resolution (Combined Stack vs Standalone FastAPI)
- **Combined stack (`http://127.0.0.1:8000/` via `scripts/start_clar.py`)**:
  - **HTTP status**: `200 OK`, `content-type: text/html; charset=utf-8`, `110,053` bytes.
  - **Served UI**: **Next.js 16 App Router** (`frontend/app/page.tsx`).
  - **DOM / HTML markers**: `title = "CLAR — See what a purchase really costs before you pay"`, `h1 = "See what a purchase really costs you before you pay."`, `__next_f` hydration markers present (`hasNextF: true`), `<html data-palette="indigo-night">` (`data-theme` unset).
  - **Backend proxy**: Next.js `frontend/next.config.mjs` rewrites `/api/:path*`, `/docs`, `/redoc`, `/openapi.json`, `/health`, `/healthz` to internal FastAPI (`http://127.0.0.1:8080` when started via `scripts/start_clar.py`); `GET http://127.0.0.1:8000/api/health` returned `200 {"status": "ok", "engine_version": "1.0.0"}`.
  - **Evidence**: `docs/frontend-v3/before/gate0-home.png`, `docs/frontend-v3/before/gate0a-nextjs-root-1280.png`, `docs/frontend-v3/before/gate0a-root-comparison.json`.
- **Standalone FastAPI (`http://127.0.0.1:8080/` or `uvicorn backend.main:app`)**:
  - **HTTP status**: `200 OK`, `150,470` bytes (`hasNextF: false`).
  - **Handler**: `backend/main.py:73-78` (`serve_frontend`) serves `frontend/index.html` (the v1 single-file app, `<title>CLAR — Pause before you pay</title>`).
  - **Evidence**: `docs/frontend-v3/before/gate0a-raw-backend-root-1280.png`, `docs/frontend-v3/before/gate0a-root-comparison.json`.
- **Plain conclusion**: On the combined stack (`scripts/start_clar.py` on `:8000`), `GET /` serves the **Next.js 16 App Router UI** (`frontend/app/page.tsx`), NOT `frontend/index.html`. Any visual judgement of `http://127.0.0.1:8000/` refers to the Next.js app.

### 1.2 Installed Toolchain & ViewTransition Support
- `node`: `v26.5.1`
- `npm`: `11.17.0`
- `next`: `16.0.10`
- `react`: `19.2.0`
- `react-dom`: `19.2.0`
- `motion`: `15.0.1`
- `tailwindcss`: `4.1.18`
- `recharts`: `2.15.4`
- `@playwright/test` / `playwright`: `1.65.2`
- **Next.js View Transitions docs & API check**:
  - `frontend/node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` **does not exist** in `next@16.0.10` (`frontend/node_modules/next/dist/docs` is absent).
  - `frontend/node_modules/next/dist/server/config-shared.d.ts:524-526` defines `experimental.viewTransition?: boolean` (default `false`).
  - `frontend/node_modules/next/dist/client/link.d.ts` does **not** include `transitionTypes` (SPEC 7.2 notes `transitionTypes` shipped in `next@16.2.0`).
  - `frontend/node_modules/@types/react/canary.d.ts:107` declares `ViewTransition`, but `require('./frontend/node_modules/react')` (`react@19.2.0` stable) exports `ViewTransition: undefined`, `unstable_ViewTransition: undefined`, `addTransitionType: undefined`, `unstable_addTransitionType: undefined`.
  - **Implication**: Gate 4 route transitions cannot rely on React `<ViewTransition>` or `next/link` `transitionTypes` on `next@16.0.10` + `react@19.2.0` without upgrading; use `document.startViewTransition` where supported + `frontend/app/template.tsx` fallback.
- **MCP check**: Only `codebase-memory-mcp` is configured in this workspace; **Figma MCP is unavailable**, so the in-app `/design-system` page serves as the live design record per SPEC 3.3.

### 1.3 Section 8.5 Known Unknown — Persona Scoring Verification
- **Verified read-only** in `backend/reasoning/engine.py` and `backend/routers/simulate.py`:
  - `EngineContext` (`backend/reasoning/engine.py:41-58`) has **no `persona` field**.
  - `classify(ctx)` (`backend/reasoning/engine.py:286-387`) has **zero references** to `persona`.
  - `evaluate_intent(intent)` (`backend/reasoning/engine.py:416-417`) explicitly states: `# Persona multiplier removed on 2026-12-06: personas are presentation-only and must never alter deterministic decision thresholds or outcomes.`
  - `backend/routers/simulate.py:50-136` never reads `profile.persona` during `/api/simulate` or `/api/simulate/guest`.
  - `frontend/app/onboarding/page.tsx:382` ("Changes wording only; the five engine thresholds stay identical.") and `frontend/app/settings/page.tsx:573` ("Changes framing and examples across CLAR. Rules and verdicts stay identical.") are **accurate**.

### 1.4 Baseline Tests & Bundle Sizes
- **Backend pytest**: `.venv\Scripts\python.exe -m pytest backend/tests/test_engine.py backend/tests/test_api.py` -> **60 passed, 6 warnings in 143.49s** (26 engine tests + 34 API tests; 0 failures).
- **Frontend TypeScript**: `cd frontend && npx tsc --noEmit` -> **exit 0** (0 errors).
- **Frontend production build**: `cd frontend && npm run build` -> **exit 0** (`CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (192 pairs)`; 19 routes built cleanly).
- **Initial JS bundle sizes (gzip, from `docs/frontend-v3/before/bundle-before.json`)**:
  - Shared base: `158.66 KB` (`527,303` raw bytes)
  - `/`: `307.85 KB` (24 chunks) | `/login`: `305.53 KB` (21 chunks) | `/check`: `393.99 KB` (28 chunks)
  - `/overview`: `442.55 KB` (25 chunks) | `/goals`: `366.63 KB` (25 chunks) | `/history`: `375.86 KB` (27 chunks)
  - `/insights`: `447.73 KB` (26 chunks) | `/sandbox`: `420.38 KB` (28 chunks) | `/settings`: `319.00 KB` (23 chunks)
  - `/data-sources`: `327.39 KB` (23 chunks) | `/design-system`: `344.71 KB` (24 chunks)
- **Playwright baseline**:
  - Active v2 suites (`a4_a11y`, `a4_core_journey`, `a4_determinism`, `a4_guest`, `a4_recovery`, `a4_trust_regressions`, `a5_features_and_motion`, `calendar-dates`): **20/20 passed** (including all 15 `a4_*` + `a5_*` tests).
  - `e2e/v2_gates.spec.ts`: **10/12 passed, 2 failed** (Gate 3 FPS measured `18` < `20` on `/design-system` in headless Chromium; Gate 6 failed writing `frontend/design-evidence/tabs/tabs-login-segmented.png`).
  - Legacy v1/v2 suites (`a11y.spec.ts` 0/2, `clar.spec.ts` 0/1, plus `core-journey`, `determinism`, `guest`, `pages`, `recovery`, `trust-regressions`, `visual`): **fail/timeout** because they target removed routes (`/app`, `/dashboard`) and obsolete labels (`"Think Clearly Before You Spend"`, `"Get Decision"`, `"Sandbox Mode"`).

---

## 2. Observed Visual, Functional & Architectural Defects (Before Baseline)

### 2.1 Mobile & Responsive Layout Defects
1. **[P0] Top bar logo overlaps theme toggle at `320px` width**
   - **Evidence**: `docs/frontend-v3/before/landing-320-light.png`, `check-320-light.png`, `history-320-light.png`, `overview-320-light.png`, `settings-320-light.png`, `goals-320-light.png`, `data-sources-320-light.png`, `onboarding-320-light.png`.
   - **Root cause**: `frontend/components/clar/top-bar.tsx:246,341` — left flex wrapper uses `min-w-0` while right flex wrapper uses `shrink-0`, allowing the `44px` theme button + account pill (`GZ Gate Zero v`) to collide with the `"CLAR"` logo text (`"CLARC"`).
2. **[P0] `CoinTower` overlaps `ProgressBar` and hides rupee figures on `/goals` at `320px`**
   - **Evidence**: `docs/frontend-v3/before/goals-320-light.png`.
   - **Root cause**: `frontend/app/goals/page.tsx:358-384` renders `<Vessel>`, `<ProgressBar>`, and `<CoinTower className="w-24">` in a single non-wrapping `flex items-end gap-4` row; at 320px, `CoinTower` overlaps `"Saved toward target"` and obscures `"₹20,000 of ₹60,000"`.
3. **[P1] `Check this spend` button overlaps amount quick chips at `320px`**
   - **Evidence**: `docs/frontend-v3/before/check-320-light.png`.
   - **Root cause**: Sticky/floating mobile submit bar sits over the `₹500 / ₹1,000 / ₹2,500 / ₹5,000` chips without sufficient scroll clearance above the bottom bar.
4. **[P1] Bottom bar obscures bottom content on `320px` initial viewport**
   - **Evidence**: `landing-320-light.png` (`"How your data is handled"` clipped behind bottom bar), `login-320-light.png` (`"Sign in with Google"` / guest button clipped), `history-320-light.png` (`Inspect` / trash actions occluded), `settings-320-light.png` (`Pointer guide` text occluded).
5. **[P1] `Settings` Light/Dark/System buttons clip text at `320px`**
   - **Evidence**: `docs/frontend-v3/before/settings-320-light.png` (`"System"` clips against the button border; `"Light"` check icon crowds the label).
6. **[P2] Permanent `10px` right-edge white strip at `320px` (`scrollWidth=310, clientWidth=320`)**
   - **Evidence**: `docs/frontend-v3/before/gallery-summary.json` (every `320px` row reports `scrollWidth: 310`) and all `*-320-light.png` screenshots.
   - **Root cause**: `frontend/app/globals.css:379` sets `scrollbar-gutter: stable` unconditionally on `html`, reserving a scrollbar gutter on mobile viewports.

### 2.2 Theme System & Token Defects (v3 Target vs Current)
7. **[P0] Only 3 themes (`data-palette`) instead of 5 `[data-theme][data-mode]` themes, and `Graphite Ice` / `Clarity Classic` are missing**
   - **Evidence**: `frontend/components/providers.tsx:24`, `frontend/app/settings/page.tsx:78-102`, `docs/frontend-v3/before/settings-1280-light.png`, `design-system-1280-light.png`.
8. **[P0] Dark mode palette preview cards render light-mode colors inside `.dark` in `/design-system`**
   - **Evidence**: `docs/frontend-v3/before/design-system-1280-dark.png` (Ocean Ink and Violet Dusk preview cards stay white `#FFFFFF` with dark text while the page is dark).
   - **Root cause**: `frontend/app/globals.css:234-235,292-293` use `.dark[data-palette='ocean-ink'], [data-palette='ocean-ink'] .dark`, missing `.dark [data-palette='ocean-ink']` when a palette attribute is placed on a descendant of `.dark`.
9. **[P1] No SSR cookie bootstrap (`clar_theme`, `clar_mode`, `clar_fx`) & default mode is `light` instead of `system`**
   - **Evidence**: `frontend/app/layout.tsx:74` hardcodes `data-palette="indigo-night"`, `frontend/components/providers.tsx:44-56,100` defaults `ThemeProvider` to `defaultTheme="light"` and applies `clar_palette` in `useEffect` after mount, causing flash of wrong palette/mode on cold load.
10. **[P1] Dark-mode `--warn` (`#FBBF24`) and `--reflect` (`#F87171`) do not match v3 Appendix A tokens; gold dot appears in Indigo Night swatch**
    - **Evidence**: `frontend/app/globals.css:177,181` (`--warn: #FBBF24` has ~1.01:1 contrast against `#F2C14E` gold); `frontend/app/settings/page.tsx:87-88` describes Indigo Night as `"Warm indigo & slate gold (default)"` with swatch `#D97706` (violates SPEC 1.7: brand hues stay cyan-to-violet; gold is only for the coin/gold-equivalent).
11. **[P1] Font system lacks per-theme lazy font loading for `Sora`, `DM Sans`, `Outfit`, `Plus Jakarta Sans`, `Geist`**
    - **Evidence**: `frontend/app/layout.tsx:3,8-27` only imports `Bricolage_Grotesque`, `Manrope`, `Inter` eagerly.

### 2.3 Verdict & Data Honesty Defects
12. **[P0] `Overview` and `Insights` mislabel `pause_rate` / `pause_count` as verdict rate instead of outcome rate**
    - **Evidence**: `docs/frontend-v3/before/overview-1280-dark.png` and `insights-1280-light.png` show `Checks by verdict: Think twice = 1` alongside `Pause rate = 0%` with subtitles `"Think twice or Pause and reconsider"` / `"Share of checks with caution or pause"` / `"Share of checks flagged Think twice or Pause"`, and `overview-1280-dark.png` labels `Paused or warned: 0`.
    - **Root cause**: `backend/routers/dashboard.py:51-54` and `backend/routers/insights.py:86-95` calculate `pause_count` from `DecisionFeedback.outcome.in_(["skipped", "delayed"])`, whereas `frontend/app/overview/page.tsx:188,369` and `frontend/app/insights/page.tsx:293,333` describe it as caution/pause *verdicts*.
13. **[P1] `LandingPreview` and `Vessel` use verdict hues (`warn`/`reflect`) for non-verdict sample budgets**
    - **Evidence**: `docs/frontend-v3/before/landing-1280-light.png` (yellow/amber `73%` budget vessel), `frontend/components/clar/landing-preview.tsx:38-43`, `frontend/components/clar/vessel.tsx:33` (`ghost: 'var(--warn-solid)'`). Violates SPEC 1.7 & 6.6.
14. **[P1] `CoinTower` uses gold coins for Savings Goal progress on `/goals`**
    - **Evidence**: `docs/frontend-v3/before/goals-1280-light.png`, `frontend/components/clar/coin-tower.tsx:32-65`. Violates SPEC 1.7 & 4 (gold coin is exclusively for gold equivalent).

### 2.4 Layout, Navigation, Liquid & Motion Gaps (vs SPEC Sections 6–8)
15. **[P1] Landing hero forces `.dark` inside light mode and uses arithmetic-only preview instead of live `POST /api/simulate/guest` check**
    - **Evidence**: `docs/frontend-v3/before/landing-1280-light.png` (dark hero directly under white top bar), `frontend/app/page.tsx:46`, `frontend/components/clar/landing-preview.tsx:29-37`.
16. **[P1] App shell uses a horizontal top nav (missing History/Settings/Data Sources) instead of desktop left liquid rail + slim utility bar with ThemeSwitcher popover**
    - **Evidence**: `frontend/components/clar/top-bar.tsx:44-73,239-485`.
17. **[P1] `VerdictOrb` is a flat CSS circle without liquid waves, tier fill levels (`40%/62%/80%`), or verdict-specific wave periods (`6s/8s/10s`)**
    - **Evidence**: `frontend/components/clar/verdict-orb.tsx:20-35`, `frontend/app/globals.css:984-1018`.
18. **[P1] `PauseCursor` defaults to `Ring` (instead of `Liquid`), uses 2 DOM dots instead of a metaball canvas, and runs its own rAF loop**
    - **Evidence**: `frontend/components/clar/pause-cursor.tsx:61-140`, `frontend/components/atmosphere.tsx:90-110` (violates SPEC 7.9 single-scheduler rule).
19. **[P1] Atmosphere route mapping diverges from SPEC 6.10 & `/onboarding` lacks liquid vessel stepper**
    - **Evidence**: `frontend/components/atmosphere.tsx:14,18-19` maps `/goals` to `'deep'` (target `'quiet'`) and `/settings` + `/data-sources` to `'quiet'` (target `'calm'`). `frontend/app/onboarding/page.tsx` + `onboarding-1280-light.png` use a linear progress bar instead of a filling liquid vessel.
20. **[P2] `@vercel/analytics/next` imported in root layout & legacy `e2e/` test drift**
    - **Evidence**: `frontend/app/layout.tsx:4,85` (verify zero third-party requests in Gate 7 network audit); `frontend/e2e/a11y.spec.ts` and legacy specs fail against current routes/copy; `v2_gates.spec.ts` Gate 3 FPS check failed (`18 fps < 20` on `/design-system`).

---

## 3. Baseline Evidence Artifacts
- `docs/frontend-v3/ROUTES.md`
- `docs/frontend-v3/before/gate0-home.png` (captured live from `http://127.0.0.1:8000/`)
- `docs/frontend-v3/before/gate0a-root-comparison.json`, `gate0a-nextjs-root-1280.png`, `gate0a-raw-backend-root-1280.png`
- `docs/frontend-v3/before/gallery-summary.json` + 72 route screenshots (`*-{320,768,1280}-{light,dark}.png`)
- `docs/frontend-v3/before/bundle-before.json`
- `docs/frontend-v3/before/lighthouse-before.json`:
  - `/`: Perf `0.71`, A11y `1.00`, LCP `1259 ms`, CLS `0.0012`, TBT `1163 ms`, FCP `1259 ms`
  - `/overview`: Perf `0.68`, A11y `1.00`, LCP `1146 ms`, CLS `0.0012`, TBT `1540 ms`, FCP `1146 ms`
  - `/check`: `NO_NAVSTART` trace error in Lighthouse headless run (`lighthouse-before.json`)
