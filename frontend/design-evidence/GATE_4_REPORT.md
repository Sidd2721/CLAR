# GATE 4 - status: PASS (Landing `/`, `/login`, `/check`, and Result `DecisionCard` + Defects P2-1..P2-10)

Date: 2026-12-07  
Branch: `frontend-liquid`

## 1. Changed Files
- `frontend/app/page.tsx`, `frontend/components/clar/landing-preview.tsx` (`/` Landing: concrete `₹2,500 = 10 work hours at ₹250/hour` line, `<Vessel>` hero demo draining sample ₹15,000 flexible budget with stated `"Example saving rate: ₹5,000/month"` assumption, `"How your data is handled"` link + 3 trust badges, `<LiquidButton>` CTAs, 5-rule detail grid tucked in collapsed `<details>`, and showcase `DecisionCard` with strongest reason dominant + rules collapsed)
- `frontend/app/login/page.tsx` (`/login`: left liquid panel with 2 CSS `<Vessel>`s on desktop & compact `160px` liquid band on mobile, zero WebGL `<canvas>`, right calm form panel with email primary, 4s Google fallback, guest continuation, practice link)
- `frontend/components/clar/amount-input.tsx` (P2-6 resting `"Try 500, 6k or 1.5l"` shorthand hint)
- `frontend/components/clar/category-tiles.tsx` (P2-5 grouped categories `Everyday`, `Lifestyle`, `Travel`, `Essentials` from `GET /api/categories`; roving arrow-key navigation across group containers; removed redundant per-tile Essential pill)
- `frontend/components/clar/persona-toggle.tsx` (P2-3 renamed `"Perspective"` -> `"Wording style"`, `"Rules and verdicts stay identical"`)
- `frontend/components/clar/intent-form.tsx` (P2-2 Required vs Optional collapsible habit numbers; P2-3 `"Save numbers to my account"` / `"Save numbers in this browser"`; P2-4 auto-toggle Essential switch when selecting Essentials category + wording `"Essential spends get a supportive result and are never marked 'Pause and reconsider'"`; `<LiquidButton>` submit)
- `frontend/components/clar/decision-card.tsx`, `frontend/app/check/page.tsx` (P2-1 dominant `pickStrongestReason` + collapsed `Why we said this` by default; Verdict `<Vessel>` + `VerdictOrb` + primary action; P2-7 personal alternatives `"In your own numbers"` before illustrative Gold/FD; P2-8 Goal `<Vessel>` + inline goal creation for both signed-in API and guest local draft; P2-10 focus on result `h2` + polite `aria-live` status announcement)
- `frontend/components/page-shell.tsx`, `frontend/app/template.tsx`, `frontend/app/onboarding/page.tsx`, `frontend/components/clar/time-ribbon.tsx`, `frontend/app/settings/page.tsx` (removed `opacity: 0` mount fade on `template.tsx` & `onboarding` that caused transient Axe mid-fade contrast reads; scoped `PageShell` focus to `pathname` so result `h2` keeps focus on `/check`; fixed dark-mode `text-[var(--reflect)]` on Settings delete trigger)
- `frontend/e2e/v2_gates.spec.ts` (Gate 4 E2E test covering `/`, `/login`, `/check`, Result hierarchy, `<= 6` interactions & `< 20s` timing, Axe 0 critical/serious, and screenshots)

## 2. Commands Run & Results
- `npx tsc --noEmit`: exit `0` (`0` errors)
- `npm run build` (`check:contrast && next build`): exit `0` (`CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (192 pairs)`, 19 routes built cleanly)
- `npx playwright test e2e/a4_ e2e/a5_ e2e/v2_gates.spec.ts`: exit `0` (`24 passed (2.0m)`)
  - All 15 existing A4/A5 tests pass without weakening any assertions
  - All 9 V2/Gate 1/Gate 3/Gate 4 tests pass (`<= 6` interactions & `< 20s` first-verdict flow verified; `parseIndianAmount` 28 cases verified)
  - `a4_a11y.spec.ts` + Gate 4 Axe scans: `0` critical/serious across all public & authenticated pages in light & dark

## 3. Visual Inspection Evidence
- `frontend/design-evidence/gate4/landing-1440-light.png` (inspected): Hero `₹2,500 = 10 work hours at ₹250/hour`, `HeroScene`, draining `<Vessel>` (`73%`), and `LandingPreview` render cleanly.
- `frontend/design-evidence/gate4/login-1440-light.png` & `login-390-light.png` (inspected): Split desktop layout + mobile `160px` liquid band with CSS `<Vessel>`, zero WebGL, clear email-primary hierarchy.
- `frontend/design-evidence/gate4/check-form-1440-light.png` (inspected): `"REQUIRED TO CHECK"`, `"Try 500, 6k or 1.5l"`, grouped categories (`EVERYDAY`, `LIFESTYLE`, `TRAVEL`, `ESSENTIALS`), `"Wording style"`.
- `frontend/design-evidence/gate4/check-result-1440-dark.png` (inspected): Verdict `<Vessel>` + `VerdictOrb` + `"Main factor: equals 24 hours of your work."`, `TimeRibbon`, Goal `<Vessel>`, personal trade-offs above Gold/FD.

## 4. Critique Pass ("Remove One Accessory")
Removed the duplicate raw engine bullet string from the `aria-live` status and header takeaway (summarizing the strongest factor cleanly instead), keeping `Why we said this` as the single canonical list of verbatim rule sentences and eliminating redundant text repetition.

## 5. Next Gate
Gate 5: Rebuild remaining routes (`/overview`, `/goals`, `/history`, `/insights`, `/sandbox`, `/settings`, `/data-sources`, `/onboarding`, `/local-auth`, `404`/`error`) per Section 9 & P2-9/P2-11.
