# GATE 6 - status: PASS (L5 Circular Route Transition, L2 layoutId Nav & Tabs, Addendum T1 3D Effects)

Date: 2026-12-07  
Branch: `frontend-liquid`

## 1. Changed Files
- `frontend/app/template.tsx` (L5 circular `clip-path` direction-aware route transition expanding from pointer click origin or directional edge, safe rapid-click `.cancel()` cleanup, `opacity: 1` preserved at all times, reduced-motion & unsupported fallback, automatic `h1` focus transfer on SPA route change)
- `frontend/components/clar/top-bar.tsx` (L2 `LayoutGroup id="clar-desktop-nav"` with `clar-nav-pill` + `clar-nav-underline` using `spring.liquid`)
- `frontend/components/clar/bottom-bar.tsx` (L2 `LayoutGroup id="clar-mobile-nav"` with `clar-mobile-nav-pill` using `spring.liquid`)
- `frontend/components/clar/persona-toggle.tsx`, `frontend/app/login/page.tsx`, `frontend/app/insights/page.tsx`, `frontend/app/settings/page.tsx` (L2 `LayoutGroup`-isolated `layoutId` stretched liquid indicators across all segmented tab controls; stabilized single-line `Create your account` heading on `/login` so pill interpolation stays purely horizontal)
- `frontend/hooks/use-tilt.ts`, `frontend/components/clar/landing-showcase.tsx`, `frontend/components/clar/landing-preview.tsx`, `frontend/components/clar/decision-card.tsx`, `frontend/components/clar/coin-tower.tsx` (Addendum T1: clamped `useTilt <= 6deg` strictly isolated to Hero Vessel, Verdict Card, and Goal Vessel, disabled on touch/reduced-motion; `CoinTower` 3D & `TimeRibbon` 3D slabs with accessible text)
- `frontend/e2e/v2_gates.spec.ts` (Gate 6 E2E test covering L5 rapid-click safety & `h1` focus, L2 desktop/mobile/segmented tabs captures in `frontend/design-evidence/tabs/`, and T1 tilt clamp & reduced-motion disable)

## 2. Commands Run & Results
- `npm run build` (`check:contrast && next build`): exit `0` (`CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (192 pairs)`, 19 routes built cleanly)
- `npx playwright test e2e/v2_gates.spec.ts -g "Gate 6"`: exit `0` (`1 passed (20.1s)`)
  - Verified rapid `Practice` -> `Check` click cancels cleanly and focuses `/check` `h1`
  - Verified SPA `Sign in` navigation moves focus to `/login` `h1`
  - Verified T1 `.tilt` `Math.abs(--rx) <= 6` and `Math.abs(--ry) <= 6`, and `0deg` / unset under `prefers-reduced-motion: reduce`

## 3. Visual Inspection Evidence (`frontend/design-evidence/tabs/`)
- `tabs-desktop-nav.png` (inspected): Settled `clar-nav-pill` + `clar-nav-underline` on `Check`.
- `tabs-mobile-nav.png` (inspected): Settled `clar-mobile-nav-pill` on `Practice` beside raised `Check` pill.
- `tabs-wording-segmented.png` (inspected): Clean `clar-wording-pill` settled on `Senior`.
- `tabs-insights-segmented.png` (inspected): Clean `clar-insights-view-pill` settled on `Data table`.
- `tabs-login-segmented.png` (inspected): Clean `clar-auth-mode-pill` settled on `Create account` with zero vertical shift.

## 4. Critique Pass ("Remove One Accessory")
Removed `useTilt` from the outer 8-column `LandingProductShowcase` wrapper so 3D pointer tilt (`<= 6deg`) lives strictly on the three Addendum T1 focal surfaces (Hero Vessel, Verdict Card, Goal Vessel) instead of tilting multi-card content blocks.

## 5. Next Gate
Gate 7: L4 liquid cursor (`Off` / `Ring` / `Liquid`, default `Ring`, `Liquid` OFF until verified; goo layer ONLY on cursor circles; hides on inputs, coarse pointers, reduced motion, auto-falls back when FPS < 50; native cursor always visible) + T2 desktop-only depth parallax scene (blobs depth 0.2, grid 0.35, vessel/coin props 0.6-1.0, lerp 0.08, disabled cleanly on coarse/reduced motion/low memory).
