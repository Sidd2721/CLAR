# CLAR Design Skill — Midnight Clarity

Design and interaction rules for the CLAR Next.js frontend. Keep this file under 250 lines.

## 1. Visual Architecture

- **Mood**: Midnight Clarity — calm luminous workspace built on deep slate/navy surfaces (`dark`) or clean off-white paper (`light`), paired with mineral teal clarity and restrained accent depth.
- **Palettes**: `indigo-night` (default), `ocean-ink`, `violet-dusk`. Active palette sets `<html data-palette="...">` paired with `.dark` via `next-themes` (`PaletteProvider` in `frontend/components/providers.tsx`).
- **Typography**: `Bricolage_Grotesque` (`--font-display`) for display headlines, `Inter` (`--font-sans`) for body and UI, `Manrope` (`--font-alt`) for secondary accents. Always import `['latin', 'latin-ext']` so `₹` (`U+20B9`) and Latin diacritics render cleanly. Set `font-variant-numeric: tabular-nums` on every rupee amount, percentage, count, and timestamp.
- **Persistent Atmosphere**: `<Atmosphere />` sets `data-atmosphere` per route (`landing`, `check`, `verdict`, `practice`, `app`) behind `z-10` page content (`PageShell`). Ambient gradient orbs and drafting grid live purely in CSS (`frontend/app/globals.css`).

## 2. Verdict Color Discipline

- Reserve `--verdict-allow` (`#15803D`/`#22C55E`), `--verdict-warn` (`#B45309`/`#F59E0B`), and `--verdict-reflect` (`#B91C1C`/`#EF4444`) strictly for semantic engine verdicts (`ALLOW`, `WARN`, `REFLECT`) and left-edge indicators (`border-l-[3px]`).
- Never use green, amber, or red as generic brand accents, decoration, or button fills outside semantic verdict feedback.

## 3. Copy & Restraint Rules

- Ground metaphors in **time**, **money**, **pause**, and **rupee** (`₹`).
- Tone is calm, neutral, non-judgmental: never celebrate skipping a spend, never guilt or shame buying, never blame the user.
- **Forbidden typography/copy patterns**:
  - No ALL-CAPS tracked eyebrow labels above headings.
  - No middle-dot (`·`) concatenated metadata strings inside headings or summary labels.
  - No appended `→` arrows in button text (`<ArrowRight />` icon or plain verb only).
  - No numbered markers on non-sequential feature cards.
  - No single-word forced color accent inside headlines.
- **Engine honesty**: Frontend never computes, overrides, or invents a verdict, rule threshold, or `reasons[]`. Only `LandingPreview` runs explicit arithmetic (`amount / hourlyIncome`) labeled as arithmetic preview.

## 4. 3D & Motion Hierarchy

- **Tier 1 (CSS/SVG 3D)**: `TimeRibbon` perspective slabs (`14px` tall ticks), `VerdictOrb` concentric depth orb, `IsometricSlabs` tilted prism cards, `CoinTower` stacked goal cylinders, `useTilt` GPU-only pointer tilt (`perspective(800px) rotateX/Y`), hover lift buttons (`.btn-primary`).
- **Tier 2 (WebGL Hero Only)**: `<HeroScene />` (`Hero3D` via R3F) only on `/`, dynamically loaded (`ssr: false`) via `requestIdleCallback`, gated behind WebGL support, `saveData === false`, and `prefers-reduced-motion: no-preference`. Falls back cleanly to `<HeroPoster />`.
- **Motion discipline**: Wrap app in `<MotionConfig reducedMotion="user">`. Never leave staggered sections at initial `opacity: 0` with long delays on scroll/mount (keep stagger tight <= `0.05s` so a11y contrast scans never catch mid-fade text).

## 5. UX & Resilience Standards

- **Rupee input**: Support natural Indian shorthand (`6k`, `1.5l`, `1.5 lakh`, `2cr`, commas) via `parseIndianAmount()` with explicit live `"= ₹..."` confirmation.
- **Explainability**: Render `VERDICT_EXPLAINERS`, rule-level `"Meaning"` disclosures (`explainReasonSentence`), `"What would change this"` comparisons, and explicit `48h` cold-start/offline feedback without hiding API failures.
- **Routing & State**: Sync filters (`month`, `verdict`, `category`, `outcome`) to URL query params wrapped in `<Suspense>`. Clear query cache and drafts on explicit logout while preserving `clar_check_draft` on session expiry (401).

## 6. Verification Checklist (Run Before Merging UI Changes)

1. `node scripts/contrast.mjs` -> 0 contrast failures across all 3 palettes x 2 modes.
2. `npx tsc --noEmit` -> 0 errors.
3. `npm run build` -> exit 0; WebGL chunk strictly scoped to `/`.
4. `npx playwright test` -> 0 critical/serious axe violations and 0 horizontal overflow (`390px`, `768px`, `1440px`) across all palettes, modes, WebGL fallback, and reduced motion.
