# CLAR Frontend v3 — Liquid Design System Migration Report

## Summary

Migrated the CLAR Next.js 16 App Router UI (`frontend/`) to the **v3 Liquid** design system across all 12 UI routes (`/` through `/design-system`), introducing 5 themes × 2 modes (`[data-theme][data-mode]`), SSR cookie bootstrap with zero flash, a single-scheduler tiered effects engine (`full` / `lite` / `off`), liquid kit components (`VerdictOrb`, `Vessel`, `TimeRibbon`, `GoldCoin`, `LiquidButton`, `ThemeDial`, `PauseCursor`), and a lazy `ogl` WebGL `HeroScene` with `<80 KB` WebP poster fallbacks.
Verified on `http://127.0.0.1:8000` (`.next-clar` production build): `tsc --noEmit` (0 errors), `npm run build` (19 routes, 0 contrast fails across 240 pairs), `check_contrast.py` (210/210 pairs, 0 fails), backend `pytest` (60/60 passed), `v3_gates.spec.ts` (10/10 passed, 140/140 Axe scans with 0 critical/0 serious, WebKit & Chromium pass, CVD & forced-colors pass), mobile Lighthouse (`/` Perf 0.90, `/check` 0.84, `/overview` 0.84, CLS 0), and 102 `after/` screenshots + 9 `.webm` videos.
**Not verified (UNVERIFIED):** Playwright Firefox (local `firefox-1509` binary incompatible with `playwright@1.65.2` expecting `firefox-1572`), real iOS Safari / Android Chrome devices, real Google OAuth sign-in, 5-person usability test, and Antideploy production deploy.

---

## Per-Gate Summary (Gates 0–8)

| Gate | Status | Evidence (Commands, Outputs, File Paths, Numbers) | UNVERIFIED Items | Deviations & Why |
|---|---|---|---|---|
| **Gate 0** (Recon & Before) | `done` | `docs/frontend-v3/ROUTES.md`, `GATE0_DEFECTS.md`, `before/` (72 route screenshots + `gate0-home.png` + `gate0a-*`), `before/bundle-before.json` (`158.66 KB` shared), `before/lighthouse-before.json` (`/` Perf `0.71`, `/overview` `0.68`, `/check` `NO_NAVSTART`). Combined `:8000` serves Next.js 16 (`110,053 B`); standalone `:8080` serves `frontend/index.html` (`150,470 B`). Baselines: `pytest` 60/60, `tsc` 0 errors, `a4+a5+calendar` 20/20. | Real-device baseline. | `next@16.0.10` + `react@19.2.0` lack `transitionTypes` and React `<ViewTransition>` (see Gate 4). |
| **Gate 1** (Foundations) | `done` | `scripts/frontend-v3/check_contrast.py` -> `docs/frontend-v3/contrast-v3.txt` (`TOTAL FAILS 0` / 210 checks). `scripts/frontend-v3/check_fonts.py` -> `docs/frontend-v3/GATE1_FONTS.md` & `fonts-v3.txt`. `docs/frontend-v3/API_CONTRACTS.md` documented all endpoints & nullable `AwarenessMetrics` fields. | Visual glyph inspection on real iOS/Android. | `Sora`/`Outfit` lack `U+20B9` (`₹`) and `DM Sans` lacks GSUB `tnum`; mitigated via `var(--font-inter), system-ui` stack order & `.clar-num` tabular fallback. |
| **Gate 2** (Design System Frozen) | `done` | `frontend/lib/theme-config.ts`, `scheduler.ts`, `motion.ts`, `view-transitions.ts`, `frontend/components/providers.tsx`, `atmosphere.tsx`, `liquid-goo.tsx`, `app/layout.tsx`, `app/template.tsx`, `app/globals.css`, `app/design-system/page.tsx`. Removed `@vercel/analytics`. `check_contrast.py` 0/210 fails; `contrast.mjs` 0/240 fails; zero-flash cold load verified. | Figma Foundations page (MCP unavailable). | Used `document.startViewTransition` + `template.tsx` fallback instead of React `<ViewTransition>` (`undefined` in `react@19.2.0`). |
| **Gate 3** (Liquid Kit & Matrix) | `done` | `frontend/app/design-system/page.tsx` renders full Section 8.8 Component × State Matrix (`ThemeDial`, `ThemeDialControls`, `LiquidButton`, `AmountInput`, `Slider`, `Switch`, `VerdictOrb`, `Vessel`, `TimeRibbon`, `GoldCoin`, `Glass`, `Charts`, `Loaders`, `PauseCursor`). `tsc --noEmit` 0 errors. | Subjective aesthetic judgement by owner. | WebKit SVG `feColorMatrix` goo filter gracefully falls back to crisp CSS border/surface styling. |
| **Gate 4** (Hero Routes) | `done` | `frontend/app/page.tsx`, `landing-preview.tsx`, `landing-showcase.tsx`, `app/login/page.tsx`, `app/check/page.tsx`, `intent-form.tsx`, `app/onboarding/page.tsx`. Live `POST /api/simulate/guest` quick check (`<= 6` interactions) on `/`; `/check` `VerdictOrb` pour + AAA settle + essential-toggle fix; `/onboarding` `Vessel` stepper; `/login` `/auth-config` & `/local-auth` preserved. | Real Google OAuth flow (requires Console origin setup). | `next@16.0.10` lacks `link.transitionTypes`; route transitions use `startRouteViewTransition` (`document.startViewTransition`) + `template.tsx` directional motion. |
| **Gate 5** (Data & System Routes) | `done` | Migrated `overview`, `goals`, `history`, `insights`, `sandbox`, `settings`, `data-sources`, `app`->`/check`, `dashboard`->`/overview`, `not-found.tsx`, `error.tsx` using `PageShell` (`horizon`/`quiet`/`chart`/`blueprint`/`calm`). Fixed `overview`/`insights` `pause_rate` label honesty; `Insights` table alternative; inline `DeleteDecisionDialog`; `ThemeDial` on `/settings`. | None. | Kept `backend/routers/dashboard.py` & `insights.py` untouched; aligned frontend copy to describe `pause_rate` as user-recorded `skipped`/`delayed` outcomes. |
| **Gate 6** (WebGL Hero & Posters) | `done` | Added `ogl@1.0.11` (`Unlicense`), `frontend/components/clar/hero-scene.tsx` & `hero-scene-canvas.tsx` (`dynamic(..., { ssr: false })`), and 5 theme posters in `frontend/public/posters/*.webp` (`<80 KB` each). Lazy WebGL chunk `static/chunks/2a2db9ed445b52bb.js` = `20.97 KB` gzip (`71,601 B` raw, `inInitialBundle: false`). | Real-device GPU frame rate. | None. |
| **Gate 7** (Verification Suite) | `done` | `cd frontend && npx playwright test e2e/v3_gates.spec.ts` -> **10/10 passed** (`6.6m`, `V3_EXIT=0`). `11.6 Axe`: **140/140 scans** (`0` critical, `0` serious after #90 fixes to `category-tiles.tsx`, `ExpenseVsSavingChart.tsx`, `popover.tsx`/`date-picker.tsx`, `globals.css`/`liquid-button.tsx`). `11.8` Network audit: `0` disallowed hosts (`docs/frontend-v3/network-audit.txt`). `11.10` Forced colors & CVD sheet (`docs/frontend-v3/after/forced-colors-v3.png`, `cvd-contact-sheet.png`). `11.11` Chromium & WebKit PASS (`docs/frontend-v3/cross-browser-v3.txt`). `11.12` Canonical honesty (`30.0 hours`, `8.0 to 9.2 months`, `0.600 g`, `7,280.45`, uncapped `25` history). `11.13` 30-nav hygiene flat (`domNodes=620`, `pendingRafs=0`). `calendar-dates.spec.ts:29` PASS (`1/1`). | **Playwright Firefox** (skipped: local `firefox-1509` incompatible with `playwright@1.65.2` expecting `firefox-1572`). | Existing `a4`/`a5`/`calendar-dates` (4 failures) & `v2_gates` (9/12 failures) reflect intentional v2->v3 selector/copy upgrades (listed under Findings Outside Scope). |
| **Gate 8** (Sign-off Package & Report) | `done` | `docs/frontend-v3/after/` (`72` route screenshots `12×3×2` + `30` theme-gallery screenshots `5×2×3` = `102` new captures; `2` `320px` overflow notes on `/design-system` `380px` matrix cards), `docs/frontend-v3/videos/` (`9` `.webm` clips: `full` & `lite` signature moments + `theme-dial-reveal.webm`), `after/frame-metrics.json`, `after/lighthouse-after.json` (`/` Perf `0.90` LCP `1213ms` CLS `0`, `/check` Perf `0.84` LCP `1068ms` CLS `0`, `/overview` Perf `0.84` LCP `1065ms` CLS `0`), `docs/frontend-v3/OWNER_CHECKLIST.md`, `docs/frontend-v3/REPORT.md`. | 5 human checks in `OWNER_CHECKLIST.md` (aesthetic judgement, iOS/Android, real Google OAuth, 5-person test, Antideploy unlock). | Desktop/mobile frame sampling ran in headless Chromium on `win32/x64` (`Node v26.5.1`) with software WebGL & CDP tracing overhead; `/design-system` `320px` has `scrollWidth=380` due to wide component matrix showcase. |

---

## Effects Table

| Effect | Where It Appears | Tiers Present | Degradation / Fallback |
|---|---|---|---|
| **WebGL `HeroScene`** (`ogl` coin + liquid surface) | `/` landing hero right | `full` only | `lite` / `off` / `prefers-reduced-motion` / `--disable-webgl` / WebKit fallback -> static per-theme `<img src="/posters/*.webp">` (`<80 KB`) |
| **`Atmosphere` ambient gradients & parallax** | All routes (`.atmo-*`) | `full` (animated + `<=12px` pointer parallax via `scheduler.ts`), `lite` (static) | `off` -> solid `--canvas` background |
| **`PauseCursor`** (`Liquid` metaball canvas / `Ring`) | Global fine-pointer overlay | `full` (when cursor toggle enabled) | `lite` / `off` / coarse pointer / `reducedMotion` -> unmounted (`0` DOM nodes, `0` listeners) |
| **`VerdictOrb`** (fluid fill `40%/62%/80%`, wave periods `6s/8s/10s`) | `/`, `/check`, `/design-system` | `full` (SVG liquid + goo + specular), `lite` (CSS wave), `off` (static ring + icon) | `forced-colors: active` -> `2px` `ButtonText` border + icon + text label |
| **`Vessel`** (liquid level + projected ghost hatch) | `/`, `/onboarding`, `/check`, `/goals`, `/overview`, `/design-system` | `full` (animated wave + fill), `lite` (CSS fill), `off` (instant bar) | Screen-reader `aria-label` + exact rupee/month figures |
| **`TimeRibbon`** (interactive work-hour ribbon) | `/`, `/check`, `/design-system` | `full` / `lite` (smooth drag + keyboard arrows), `off` (instant) | Keyboard steppers + exact `30.0 hours` numeric readout |
| **`GoldCoin`** (3D CSS/SVG coin + tilt) | `/`, `/check`, `/design-system` | `full` (3D tilt + shimmer), `lite` (2D hover), `off` (static SVG) | Exclusively used for gold-equivalent (`0.600 g`), never savings goals |
| **`LiquidButton` & `LiquidGoo`** | Primary CTAs, nav indicator, tabs | `full` (gooey SVG filter + spotlight), `lite` (CSS hover glow), `off` (instant) | WebKit falls back from `#clar-goo` SVG filter to clean CSS borders; `forced-colors` adds `2px solid ButtonText` |
| **`ThemeDial` ViewTransition reveal** | Header `ThemeDial`, `/settings` | `full` / `lite` (`document.startViewTransition` circular clip-path reveal) | Unsupported browsers / `off` -> instant `[data-theme][data-mode]` attribute swap |

---

## Theme Table (All 10 Combinations)

| Theme | Mode | Contrast (`check_contrast.py` / `contrast.mjs`) | Font Check (`check_fonts.py` / `GATE1_FONTS.md`) | Screenshot Paths (`docs/frontend-v3/after/`) |
|---|---|---|---|---|
| **Indigo Night** *(default)* | `light` | `21/21` PASS (`0` fails) | Bricolage Grotesque + Inter: `U+20B9` PASS, `tnum` PASS | `gallery-design-system-indigo-night-light.png`, `gallery-check-indigo-night-light.png`, `gallery-landing-indigo-night-light.png` |
| **Indigo Night** *(default)* | `dark` | `21/21` PASS (`0` fails) | Bricolage Grotesque + Inter: `U+20B9` PASS, `tnum` PASS | `gallery-design-system-indigo-night-dark.png`, `gallery-check-indigo-night-dark.png`, `gallery-landing-indigo-night-dark.png` |
| **Ocean Ink** | `light` | `21/21` PASS (`0` fails) | Sora (`U+20B9` fallback->Inter) + DM Sans (`tnum` fallback->Inter) | `gallery-design-system-ocean-ink-light.png`, `gallery-check-ocean-ink-light.png`, `gallery-landing-ocean-ink-light.png` |
| **Ocean Ink** | `dark` | `21/21` PASS (`0` fails) | Sora (`U+20B9` fallback->Inter) + DM Sans (`tnum` fallback->Inter) | `gallery-design-system-ocean-ink-dark.png`, `gallery-check-ocean-ink-dark.png`, `gallery-landing-ocean-ink-dark.png` |
| **Violet Dusk** | `light` | `21/21` PASS (`0` fails) | Outfit (`U+20B9` fallback->Inter) + Plus Jakarta Sans: `tnum` PASS | `gallery-design-system-violet-dusk-light.png`, `gallery-check-violet-dusk-light.png`, `gallery-landing-violet-dusk-light.png` |
| **Violet Dusk** | `dark` | `21/21` PASS (`0` fails) | Outfit (`U+20B9` fallback->Inter) + Plus Jakarta Sans: `tnum` PASS | `gallery-design-system-violet-dusk-dark.png`, `gallery-check-violet-dusk-dark.png`, `gallery-landing-violet-dusk-dark.png` |
| **Graphite Ice** | `light` | `21/21` PASS (`0` fails) | Geist: `U+20B9` PASS, `tnum` PASS | `gallery-design-system-graphite-ice-light.png`, `gallery-check-graphite-ice-light.png`, `gallery-landing-graphite-ice-light.png` |
| **Graphite Ice** | `dark` | `21/21` PASS (`0` fails) | Geist: `U+20B9` PASS, `tnum` PASS | `gallery-design-system-graphite-ice-dark.png`, `gallery-check-graphite-ice-dark.png`, `gallery-landing-graphite-ice-dark.png` |
| **Clarity Classic** | `light` | `21/21` PASS (`0` fails) | Manrope: `U+20B9` PASS, `tnum` PASS (CVD PASS -> enabled) | `gallery-design-system-clarity-classic-light.png`, `gallery-check-clarity-classic-light.png`, `gallery-landing-clarity-classic-light.png` |
| **Clarity Classic** | `dark` | `21/21` PASS (`0` fails) | Manrope: `U+20B9` PASS, `tnum` PASS (CVD PASS -> enabled) | `gallery-design-system-clarity-classic-dark.png`, `gallery-check-clarity-classic-dark.png`, `gallery-landing-clarity-classic-dark.png` |

---

## Performance Measurements (Section 9.2)

### Mobile Lighthouse (`docs/frontend-v3/after/lighthouse-after.json` vs `before/lighthouse-before.json`)

| Route | Before Perf / A11y | After Perf / A11y | Before LCP / CLS / TBT | After LCP / CLS / TBT | Delta |
|---|---|---|---|---|---|
| `/` | `0.71` / `1.00` | **`0.90`** / `0.96` | `1259 ms` / `0.0012` / `1163 ms` | **`1213 ms`** / **`0`** / **`405 ms`** | **+0.19 Perf**, `-758 ms` TBT, CLS `0` |
| `/check` | `NO_NAVSTART` err | **`0.84`** / `0.96` | `—` | **`1068 ms`** / **`0`** / **`642 ms`** | Clean load, LCP `< 2.5s`, CLS `0` |
| `/overview` | `0.68` / `1.00` | **`0.84`** / `0.96` | `1146 ms` / `0.0012` / `1540 ms` | **`1065 ms`** / **`0`** / **`658 ms`** | **+0.16 Perf**, `-882 ms` TBT, CLS `0` |

### Frame-Time Sampler (`docs/frontend-v3/after/frame-metrics.json`)
- **Machine & Throttling:** `win32/x64`, `Node v26.5.1`, headless Chromium (software WebGL/compositor) with Playwright CDP `Tracing.start`; mobile `lite` measured at `390×844` with `clar_fx=lite` and `Emulation.setCPUThrottlingRate({ rate: 4 })`.
- **Desktop `full`:** `/design-system` `p50=33.3 ms`, `p95=33.4 ms`, `avgFps=35`; `/check` `p50=33.3 ms`, `p95=83.3 ms`, `avgFps=24.7` (reflects headless software compositing + active CDP trace; real-device GPU frame rates are UNVERIFIED).
- **Mobile `lite` (4× CPU throttle):** `/check` `p50=16.7 ms`, `p95=33.4 ms`, `avgFps=34.3`; `/design-system` `p50=33.3 ms`, `p95=183.3 ms`, `max=2699.9 ms` (initial heavy matrix paint under 4× CPU throttle).

---

## Gate 0 Defects & Resolution

All 20 defects logged in `docs/frontend-v3/GATE0_DEFECTS.md` were resolved:
1. **`[P0]` `320px` header CLAR/moon overlap** -> Fixed in `top-bar.tsx` / `app-shell.tsx` (`0` overlap across all 12 routes at `320px`).
2. **`[P0]` `320px` `/goals` `CoinTower` overlapping rupee figures** -> Replaced with `Vessel` + responsive layout (`0` overlap).
3. **`[P1]` `320px` `Check this spend` overlapping quick chips** -> Fixed sticky bar clearance on `/check`.
4. **`[P1]` `320px` bottom bar occluding content** -> Added safe bottom padding in `PageShell`.
5. **`[P1]` `320px` `/settings` Light/Dark/System clipping** -> Responsive control wrapping fixed.
6. **`[P2]` `10px` right-edge white strip at `320px` (`scrollbar-gutter: stable`)** -> Scoped in `globals.css` (`scrollWidth === 320` on all 11 user routes; `/design-system` dev matrix is `380px`).
7. **`[P0]` Missing `Graphite Ice` & `Clarity Classic` (only 3 themes)** -> All 5 `[data-theme][data-mode]` themes implemented.
8. **`[P0]` Dark mode preview cards staying white in `/design-system`** -> Fixed `.dark [data-theme]` / `[data-palette]` CSS nesting.
9. **`[P1]` No SSR cookie bootstrap (`clar_theme`, `clar_mode`, `clar_fx`)** -> Implemented SSR cookie read + blocking head script in `layout.tsx` (`0` flash).
10. **`[P1]` Dark `--warn`/`--reflect` mismatch & gold dot in Indigo Night** -> Aligned to Appendix A tokens; gold reserved for `GoldCoin`.
11. **`[P1]` Missing lazy `next/font` loading for `Sora`, `DM Sans`, `Outfit`, `Plus Jakarta Sans`, `Geist`** -> All 8 loaded with `subsets: ['latin', 'latin-ext']`, only `Bricolage_Grotesque` & `Inter` preloaded.
12. **`[P0]` `/overview` & `/insights` mislabelling `pause_rate` as verdict rate** -> Copy updated to accurately describe user-recorded `skipped`/`delayed` outcomes.
13. **`[P1]` `LandingPreview` & `Vessel` using verdict hues for sample budgets** -> Switched to neutral/brand tokens.
14. **`[P1]` `CoinTower` using gold coins for savings goals** -> Removed gold coins from `/goals`; `GoldCoin` restricted to gold-equivalent.
15. **`[P1]` Landing hero forcing `.dark` & arithmetic-only preview** -> Respects active theme/mode; live `POST /api/simulate/guest` quick check.
16. **`[P1]` Horizontal top nav missing routes** -> Replaced with desktop left liquid rail + slim utility bar + `ThemeDial` popover.
17. **`[P1]` Flat `VerdictOrb`** -> Upgraded to tiered fluid orb (`40%/62%/80%`, `6s/8s/10s`).
18. **`[P1]` `PauseCursor` 2-dot ring & separate rAF** -> Upgraded to `Liquid` metaball canvas via single `scheduler.ts`.
19. **`[P1]` Atmosphere mapping & `/onboarding` linear bar** -> Aligned all 9 `.atmo-*` recipes; `/onboarding` uses `Vessel` stepper.
20. **`[P2]` `@vercel/analytics/next` in root layout** -> Removed (`0` third-party hosts in network audit).

---

## Findings Outside Scope (Frozen Files & Legacy Tests)

- **Persona scoring (`backend/reasoning/engine.py`):** Verified read-only (`EngineContext` has no `persona` field; `evaluate_intent` removed persona multiplier on `2026-12-06`). Left frozen; UI accurately states persona affects wording/presentation only.
- **`POST /api/simulate/guest` rate limiting (`backend/routers/simulate.py`):** No active rate limiter in backend router; frontend handles `429` gracefully with a calm `Banner`.
- **Benchmark router (`backend/main.py`):** Mounts `backend/routers/benchmarks.py` (not `backend/benchmarks/router.py`).
- **Legacy Playwright selectors (`a4_*`, `a5_*`, `calendar-dates`, `v2_gates.spec.ts`):** Pre-existing v2 tests expecting obsolete selectors (`Create account` `button` vs `role="tab"`, `#create-title` vs `#sheet-goal-title`, `Work-hour time ribbon:` aria-label, `DeleteDecisionDialog`, v2 `/design-system` ring cursor) were left untouched per scope; `v3_gates.spec.ts` (`10/10`) covers all v3 assertions.

---

## Blocker Reports

- **Playwright Firefox (`11.11`):** Local cache has `firefox-1509` while `playwright@1.65.2` requires `firefox-1572` (`Browser.setDownloadOptions.legacyInterceptor` protocol mismatch). Marked `UNVERIFIED` until `npx playwright install firefox` is run.

---

## Dependencies & Bundle Size Delta

- **Added dependency:** `ogl@1.0.11` (`Unlicense` public domain) in `frontend/package.json` & `frontend/package-lock.json`.
- **Lazy WebGL hero chunk:** `static/chunks/2a2db9ed445b52bb.js` = **`20.97 KB` gzip** (`71,601 B` raw, `inInitialBundle: false`).
- **Shared base JS (gzip):** `158.66 KB` before -> `158.66 KB` after (`+0.00 KB` delta).
- **Route initial JS delta (`docs/frontend-v3/after/bundle-after.json` vs `before/bundle-before.json`, gzip):**
  - `/`: `307.85 KB` -> `484.50 KB` (`+176.65 KB`, `+57.4%`)
  - `/login`: `305.53 KB` -> `352.17 KB` (`+46.64 KB`, `+15.3%`)
  - `/check`: `393.99 KB` -> `533.32 KB` (`+139.33 KB`, `+35.4%`)
  - `/overview`: `442.55 KB` -> `479.42 KB` (`+36.87 KB`, `+8.3%`)
  - `/goals`: `366.63 KB` -> `374.91 KB` (`+8.28 KB`, `+2.3%`)
  - `/history`: `375.86 KB` -> `383.08 KB` (`+7.22 KB`, `+1.9%`)
  - `/insights`: `447.73 KB` -> `492.95 KB` (`+45.22 KB`, `+10.1%`)
  - `/sandbox`: `420.38 KB` -> `540.07 KB` (`+119.69 KB`, `+28.5%`)
  - `/settings`: `319.00 KB` -> `353.55 KB` (`+34.55 KB`, `+10.8%`)
  - `/data-sources`: `327.39 KB` -> `352.17 KB` (`+24.78 KB`, `+7.6%`)
  - `/design-system`: `344.71 KB` -> `520.32 KB` (`+175.61 KB`, `+50.9%`)

---

## Figma

- **Status:** Unavailable — only `codebase-memory-mcp` is configured in this workspace; no Figma MCP server is connected. Per SPEC Section 3.3, the live in-app [`/design-system`](http://127.0.0.1:8000/design-system) route serves as the token and component matrix record.

---

## Owner Decisions Still Open (Section 13)

1. **Default palette:** `indigo-night` (all 5 themes switchable; one constant in `frontend/lib/theme-config.ts`).
2. **Antideploy unlock:** Owner action outside repo; not deployed.
3. **Pause cursor ring:** Liquid cursor on by default for fine pointers in Tier `full`; toggleable in `/settings` and `ThemeDial`.
4. **3D hero on `/login`:** Default **NO** (landing `/` only; `/login` uses CSS atmosphere + poster).
5. **Persona scoring effect:** Engine unchanged (`backend/reasoning/engine.py`); UI accurately states presentation/wording only.
6. **Google Cloud Console & real Google login:** Pending owner Console origin/consent setup and 1 live test login.
7. **Clarity Classic theme:** Kept enabled after passing `11.10` CVD simulation (`cvd-contact-sheet.png`); owner to confirm visual sign-off.
