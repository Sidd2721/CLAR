# GATE 5 - status: PASS (Remaining Routes, Insights Table, Practice P2-11, Data Sources P2-9 & Inline Delete)

Date: 2026-12-07  
Branch: `frontend-liquid`

## 1. Changed Files
- `frontend/app/overview/page.tsx` (`/overview`: `<LiquidButton>` primary CTA + L1 `<Vessel>` paired with `<ProgressBar>` & `<CoinTower>` in Active Goal)
- `frontend/app/goals/page.tsx` (`/goals`: `<LiquidButton>` `"Add goal"` CTA, L1 `<Vessel>` on goal cards, dark-safe `text-[var(--reflect)]`, and in-page `"Confirm delete"` / `"Cancel"` confirmation with zero `confirm()`)
- `frontend/app/history/page.tsx` (`/history`: dark-safe `text-[var(--reflect)]` on delete buttons + in-page `"Confirm delete"` / `"Cancel"` confirmation inside Inspect drawer)
- `frontend/app/insights/page.tsx` (`/insights`: `Charts` / `Data table` segmented toggle rendering accessible `<table>` alternatives for both Verdicts & Categories + monthly pause `<Vessel>`)
- `frontend/app/sandbox/page.tsx` (`/sandbox` Practice P2-11: `"Example, editable"` badges, `"Assumptions"` drawer with reset defaults, `"Save this experiment"` for signed-in API & guest browser storage, `"Apply this saving to a goal"` action, in-page delete confirmation, and L1 monthly saving `<Vessel>`)
- `frontend/app/data-sources/page.tsx` (`/data-sources` P2-9: `"Last checked:"` live timestamp, Refresh explanation copy, offline banner + error retry state)
- `frontend/app/onboarding/page.tsx` (`/onboarding`: L1 flexible-budget `<Vessel>` preview in Step 2 + `<LiquidButton>` submit CTA)
- `frontend/app/settings/page.tsx` (`/settings`: `"Wording style"` label alignment with P2-3)
- `frontend/app/not-found.tsx` & `frontend/app/error.tsx` (`<LiquidButton>` CTA + dark-safe `text-[var(--reflect)]`)
- `frontend/components/clar/liquid-button.tsx` & `frontend/app/globals.css` (fixed `asChild` `<Slot>` inline flex layout so `<Link>` children keep horizontal icon+label alignment above `.btn-liquid::before`)
- `frontend/e2e/v2_gates.spec.ts` (Gate 5 E2E test covering Insights table, Practice P2-11, Data Sources P2-9, Goals inline delete, 360/390/768/1440 responsive & signed-out/in light/dark evidence)

## 2. Commands Run & Results
- `npx tsc --noEmit`: exit `0` (`0` errors)
- `npm run build` (`check:contrast && next build`): exit `0` (`CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (192 pairs)`, 19 routes compiled cleanly)
- `npx playwright test e2e/a4_ e2e/a5_ e2e/v2_gates.spec.ts` (run on Gate 5 routes): exit `0` (`25 passed (2.3m)` — all 15 existing A4/A5 tests + 10 V2/Gate 1..5 tests, Axe 0 critical/serious across all routes light & dark)
- `npx playwright test e2e/v2_gates.spec.ts` (re-run after `LiquidButton asChild` layout fix): exit `0` (`10 passed (59.1s)`)
- Native dialog audit (`Select-String` for `alert(` / `confirm(` / `prompt(`): `0` occurrences across `frontend/app`, `frontend/components`, `frontend/contexts`, `frontend/hooks`

## 3. Visual Inspection Evidence
- `frontend/design-evidence/gate5/signedout-overview-360-light.png` (inspected): Clean 360px layout, inline `+ Check a spend` `<LiquidButton>`, signed-out `Sample data` card with zero overflow.
- `frontend/design-evidence/gate5/data-sources-390-light.png` (inspected): Clean 390px layout, `Refresh` button + `Last checked:` timestamp + Refresh explanation.
- `frontend/design-evidence/gate5/sandbox-1440-dark.png` (inspected): Blueprint grid, `Example, editable` labels, liquid sliders, `Save this experiment`, `Apply this saving to a goal`.
- `frontend/design-evidence/gate5/goals-1440-light.png` (inspected): `<Vessel>` (`25%`) + `<ProgressBar>` + `<CoinTower>` + `GoalImpactReadout` + dark-safe `Delete`.
- `frontend/design-evidence/gate5/insights-table-1440-light.png` (inspected): Monthly pause `<Vessel>`, `Charts` / `Data table` toggle, accessible `<table>` rows for verdicts & categories.
- `frontend/design-evidence/gate5/overview-1440-dark.png` (inspected): Inline `+ Check a spend`, 4 KPI tiles, Recharts bars, active goal card.

## 4. Critique Pass ("Remove One Accessory")
Removed the extra wrapper `<span>` inside `LiquidButton` whenever `asChild={true}` is passed, letting Radix `Slot` pass `.btn-liquid` directly onto `<Link>` so icons and labels never stack vertically inside link CTAs.

## 5. Next Gate
Gate 6: L5 circular clip-path direction-aware route transition, L2 `layoutId` stretched liquid nav indicator (desktop header + mobile bottom nav + segmented tabs), and Addendum T1 3 signature 3D effects (`useTilt <= 6deg`, `CoinTower` 3D, `TimeRibbon` 3D slabs).
