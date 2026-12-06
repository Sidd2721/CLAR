# GATE 1 - status: PASS (P0-1, P0-2, P1-1..P1-4 fixes verified)

Date: 2026-12-07  
Branch: `frontend-liquid`

## Changed Files
- `frontend/lib/format.ts` (`formatPct` boundary formatter + `formatPercent` delegation)
- `frontend/components/clar/ticker.tsx` (preserve fractional precision in `useTransform`)
- `frontend/components/clar/decision-card.tsx` (high-precision local flexible-budget ratio fallback + `formatPct`)
- `frontend/app/check/page.tsx` (pass `monthlyIncome` & `discretionaryBudget` props; guest banner `"Sign in to save checks"` CTA + `"Practice"` secondary link)
- `frontend/app/overview/page.tsx` (`formatPct` pause rate + signed-out `SamplePreviewShell`)
- `frontend/app/goals/page.tsx` (signed-out `SamplePreviewShell` with `CoinTower` & `ProgressBar`)
- `frontend/app/insights/page.tsx` (`formatPct` pause rate + signed-out `SamplePreviewShell` with Recharts chart)
- `frontend/components/clar/sample-preview.tsx` (reusable locked `SAMPLE` preview wrapper)
- `frontend/components/clar/banner.tsx` (`flex-col sm:flex-row` mobile stacking)
- `frontend/components/clar/top-bar.tsx` (guest nav order `Check`, `Practice` first + `Lock` + `"needs sign-in"` accessible labels)
- `frontend/components/clar/bottom-bar.tsx` (mobile raised liquid `Check` pill without truncation at `360`/`390`/`412` + guest nav order)
- `frontend/app/login/page.tsx` (`4000ms` timeout, `"Google sign-in isn't available right now. Use email above."`, email path primary)
- `frontend/app/settings/page.tsx` (high-contrast `--control-border` / solid `bg-card` + non-colour check marks)
- `frontend/app/globals.css` (Addendum Light/Dark palettes, `--control-border`, `--focus-ring`, `--sunken`, dark chart tokens)
- `frontend/package.json` (wired `check:contrast` and chained into `build`)
- `scripts/contrast.mjs` (192-pair WCAG audit across 3 palettes × 2 modes -> `frontend/design-evidence/contrast.txt`)
- `frontend/e2e/v2_gates.spec.ts` (added unit/E2E assertions for `P0-1`, `P1-1..P1-4`)

## Commands Run & Results
- `npx tsc --noEmit`: exit `0` (`0` errors)
- `npm run check:contrast`: exit `0` (`CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (192 pairs)`)
- `npm run build`: exit `0` (runs `check:contrast` + `next build`, 19 routes built cleanly)
- `npx playwright test e2e/a4_ e2e/a5_ e2e/v2_gates.spec.ts`: exit `0` (`22 passed (2.8m)` — all 15 A4/A5 tests + 7 V2/Gate 1 tests + Axe `total=0, critical=0, serious=0`)

## Evidence Files
- `frontend/design-evidence/contrast.txt` (192 token pairs across 3 palettes × 2 modes)
- `frontend/design-evidence/gate1/check-guest-360-light.png` (visually verified: stacked banner, readable bottom nav `Check`)
- `frontend/design-evidence/gate1/check-guest-390-light.png` (visually verified)
- `frontend/design-evidence/gate1/check-guest-412-light.png`
- `frontend/design-evidence/gate1/signedout-overview-1440-light.png` (visually verified: `Sample data` overlay + `Check`/`Practice` first guest nav)
- `frontend/design-evidence/gate1/signedout-goals-1440-light.png`
- `frontend/design-evidence/gate1/signedout-insights-1440-light.png`
- `frontend/design-evidence/gate1/settings-1440-dark.png` (visually verified: control borders, check cues, contrast)
- `frontend/design-evidence/gate1/data-sources-1440-dark.png`

## Verified vs Unverified
- **Verified:** `formatPct` boundary tests, live `/check` `500/15000 -> 3.3% of flexible budget`, mobile `360/390/412` overflow + banner/bottom-nav layout, signed-out locked previews & guest nav order, 4s Google blocked-script fallback, 192-pair contrast table, all 22 E2E/Axe tests.
- **Unverified:** Real live Google OAuth login (requires human browser interaction + Google Cloud Console Save propagation); Antideploy deploy (blocked by H4 / free limit).

## Critique Pass (Gate 1)
Removed the `.btn-primary` horizontal `20px` padding reuse inside mobile `BottomBar`'s centre `Check` button instead of shrinking font size or truncating — giving the icon and label clean breathing room across `360px`–`412px`.

## Next Gate
Gate 2: Upgrade `lib/motion.ts` presets, 5-layer `Atmosphere` (`document.hidden` pause, blobs, vignette, grain), solid `@supports` glass fallback, verify rupee glyph (`U+20B9`) font rendering, and build out `/design-system` as a comprehensive all-states × 3-palettes specimen.
