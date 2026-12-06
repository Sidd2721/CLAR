# GATE 3 - status: PASS (Liquid Primitives L1, L3, L6 + Chromium & WebKit Verified)

Date: 2026-12-07  
Branch: `frontend-liquid`

## 1. Changed Files
- `frontend/components/clar/vessel.tsx` (L1 `<Vessel level ghostLevel hue label valueText size showLabel animate />` SVG with doubled animated wave paths, meniscus stroke, specular highlight, `<= 6` rising bubbles, and `ghostLevel` delta band + dashed meniscus)
- `frontend/components/clar/liquid-button.tsx` (L3 `<LiquidButton>` tracking pointer-entry `--lx`/`--ly` for radial hover fill, active press squish `scale(0.97, 0.95)`, and `--focus-ring`)
- `frontend/components/clar/liquid-goo.tsx` (L6 `<LiquidGooFilter />` `<filter id="clar-goo">` strictly for small `aria-hidden` shape layers, plus `<GooShapeAccent />` and `useSupportsGoo()` with automatic plain-pill fallback on Safari/WebKit and `prefers-reduced-motion: reduce`)
- `frontend/components/ui/switch.tsx` (L6 thumb stretch on press + smooth cubic glide + high-contrast `--control-border`)
- `frontend/components/ui/slider.tsx` (L6 liquid gradient track `var(--liquid)` + crisp thumb ring & active scale)
- `frontend/components/clar/progress-bar.tsx` (L6 travelling meniscus sweep + leading meniscus edge + `ghostValue` overlay)
- `frontend/app/globals.css` (L1 wave/bubble keyframes, L3 `.btn-liquid` radial clip-path & squish, L6 `.clar-progress-fill::after` meniscus sweep, `.clar-skeleton::after` liquid shimmer, `.clar-goo-layer`, and `prefers-reduced-motion` rules preserving static liquid fill while pausing animations)
- `frontend/components/providers.tsx` & `frontend/components/clar/index.ts` (mounted global `<LiquidGooFilter />` and exported new primitives)
- `frontend/app/design-system/page.tsx` (Gate 3 L1/L3/L6 states matrix + formatted `₹4,200` tile)
- `frontend/playwright.config.ts` & `frontend/e2e/v2_gates.spec.ts` (added optional `PW_WEBKIT=1` WebKit project + Gate 3 states/reduced-motion/WebKit/FPS/Axe verification)

## 2. Commands Run & Results
- `npm run build` (`npm run check:contrast && next build`): exit `0`
  - `CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (192 pairs)`
  - `next build`: 19 routes built cleanly
- `npx playwright test e2e/v2_gates.spec.ts` (Chromium): exit `0` (`8 passed (1.3m)`)
  - Includes Gate 3: 5 `<Vessel>` hues & ghost bands, `LiquidButton` `--lx` pointer-entry tracking, `svg-goo` mode on Chromium, interactive `<Slider>` -> `<Vessel>` binding (`62% -> 63%`), Axe `0` critical/serious, and `prefers-reduced-motion` verifying `plain-pill` + `animationName === 'none'`
- `PW_WEBKIT=1 npx playwright test --project=webkit e2e/v2_gates.spec.ts -g "Gate 3"` (WebKit 27.2): exit `0` (`1 passed (24.2s)`)
  - Verified WebKit automatic `data-goo-mode="plain-pill"` Safari/WebKit fallback, `<Vessel>` SVG clipping & meniscus rendering, `<Slider>`, `<Switch>`, and Axe `0` critical/serious

## 3. FPS & Performance Note
- Measured via 700ms `requestAnimationFrame` loop on `/design-system` (5 animated `<Vessel>` components + 3 `.atmo-blob` layers + travelling meniscus + skeleton shimmer):
  - Headless Chromium (software SwiftShader compositor): `25 fps` (`[Gate3-FPS] browser=chromium fps=25`), zero layout shift, transform-only animations (`will-change: transform` on wave paths/bubbles).
  - Headless Windows WebKit (`webkit-2388`): `1 fps` (`[Gate3-FPS] browser=webkit fps=1`) due to Windows headless WebKit's 1Hz un-vsynced `rAF` timer; CSS animations and interactive controls remain responsive.
  - Note: Production pages render at most 1–2 `<Vessel>` instances at once (vs 5 simultaneously on `/design-system`).

## 4. Visual Inspection Evidence
- `frontend/design-evidence/gate3/design-system-gate3-light.png` (inspected): All 5 vessels, `Budget drain` / `Goal boost` ghost bands, liquid slider track, `LiquidButton` trio, `Goo accent` (`svg-goo`), `ProgressBar` meniscus, and `₹4,200` tile align cleanly.
- `frontend/design-evidence/gate3/design-system-gate3-dark.png` (inspected): Clean contrast on dark surfaces, crisp meniscus highlights and glass rims.
- `frontend/design-evidence/gate3/design-system-gate3-webkit.png` (inspected): Clean `plain-pill` fallback on `Goo accent`, crisp SVG vessel rendering in WebKit.

## 5. Critique Pass ("Remove One Accessory")
Removed the `color-mix(..., var(--liquid))` dark-text hover inversion on `.btn-liquid` (`--ink-on-liquid`) in favor of keeping `--on-brand` over a brand-anchored radial glow gradient, preventing mid-gradient contrast dips on dark indigo while keeping the pointer-entry liquid wave crisp.

## 6. Next Gate
Gate 4: Rebuild `/`, `/login`, `/check`, and Result (`DecisionCard`) per Section 9 & Defects P2-1..P2-10.
