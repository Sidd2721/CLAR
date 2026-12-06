# Gate 7 Report — L4 3-Mode Liquid Cursor & T2 Desktop Depth Parallax

## 1. Implementation Summary

### L4 Liquid Cursor (`Off` / `Ring` / `Liquid`)
- **State & Persistence** (`frontend/contexts/SessionContext.tsx`): Added `CursorMode = 'off' | 'ring' | 'liquid'` (default `'ring'`, persisted in `clar_cursor_mode` with backward-compatible `cursorEnabled` / `setCursorEnabled`).
- **3-Mode Cursor Component** (`frontend/components/clar/pause-cursor.tsx`):
  - **Modes**: `Off` renders nothing; `Ring` renders the crisp outer ring; `Liquid` renders a small trailing droplet cluster (`<= 4` small circles inside `.clar-goo-layer` referencing `#clar-goo`, zero text inside the goo layer, Safari/WebKit safe via `useSupportsGoo()` falling back to `Ring`).
  - **Safety & Accessibility**: Native pointer (`cursor`) is always preserved (never `cursor: none`); hides cleanly when hovering `input`, `textarea`, `select`, `[contenteditable]`, `a`, `button`, or `[role="button"]`; disabled automatically on `(pointer: coarse)`, `(prefers-reduced-motion: reduce)`, and `(forced-colors: active)`.
  - **FPS Auto-Fallback**: Measures sustained frame intervals via `requestAnimationFrame` in `Liquid` mode; if FPS drops below `50` across consecutive checks, automatically falls back to effective `ring` mode (`data-cursor-effective="ring"`).
- **Settings Control** (`frontend/app/settings/page.tsx`): Replaced the binary cursor toggle with a `LayoutGroup id="clar-cursor-tabs"` segmented selector (`Off` / `Ring` / `Liquid`) with `data-cursor-mode-btn` hooks and explanatory helper copy.

### T2 Desktop Depth Parallax
- **Atmosphere & Driver** (`frontend/components/atmosphere.tsx`, `frontend/app/globals.css`):
  - Active strictly when desktop fine pointer is present (`min-width: 1024px`, `pointer: fine`, not `pointer: coarse`, not `prefers-reduced-motion: reduce`, not `navigator.connection.saveData`, not `navigator.deviceMemory <= 2`).
  - Uses mouse delta with smooth `lerp = 0.08` to update `--clar-px` and `--clar-py` on `document.documentElement` (`data-parallax="active" | "disabled"`).
  - Applies layered parallax depths: background atmosphere blobs (`0.2x`), `.grid-floor` (`0.35x`), and `.parallax-prop` foreground props in `hero-poster.tsx` & `landing-preview.tsx` (`0.65x`–`0.85x`).

### A11y / Transition Fix Encountered During Gate 7 Verification
- **Data Sources Axe Race Fix** (`frontend/components/ui/button.tsx`, `frontend/app/data-sources/page.tsx`): Removed `opacity` from `buttonVariants` default transition (`transition-[color,background-color,border-color,box-shadow,transform]`) and replaced `disabled={sourcesQuery.isFetching}` with `aria-busy={sourcesQuery.isFetching}` + click guard (`disabled={!isOnline}`), preventing a transient `0.5 -> 1.0` opacity mid-transition frame (`#828591` on `#f9fafc`, 3.51:1) from failing Axe on initial hydration.

---

## 2. Verification & Exact Command Outputs

### Build & Typecheck
```powershell
Set-Location frontend; $env:BACKEND_URL='http://127.0.0.1:8001'; npx tsc --noEmit && npm run build
```
- `npx tsc --noEmit`: exit `0`
- `npm run check:contrast`: `CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (192 pairs)` (exit `0`)
- `next build`: `19/19` static/dynamic routes compiled cleanly (exit `0`)

### Playwright Full Gate 1–7 + A4/A5 Suite
```powershell
Set-Location frontend; $env:BACKEND_URL='http://127.0.0.1:8001'; npx playwright test e2e/a4_ e2e/a5_ e2e/v2_gates.spec.ts
```
- **Result**: `27 passed (2.7m)` (exit `0`)
- Includes `Gate 7: L4 Liquid cursor (Off/Ring/Liquid, default Ring, hides on inputs/reduced, FPS<50 fallback, native cursor) + T2 Parallax (8.9s)` verifying:
  - Default mode is `ring`, switching to `liquid` mounts `.clar-goo-layer` with 0 text inside goo circles.
  - Hovering `#amount` hides the custom ring (`data-cursor-hidden="true"`) while native cursor stays visible (`!= "none"`).
  - Switching to `off` unmounts `[data-testid="pause-cursor"]`.
  - `reducedMotion: 'reduce'` disables both cursor and parallax (`data-parallax="disabled"`).
  - Desktop `1440x900` fine pointer activates parallax and shifts `--clar-px` on pointer move; mobile `390x844` coarse pointer disables both cursor and parallax.
  - Throttled `~31fps` frame loop in `Liquid` mode triggers automatic fallback to `data-cursor-effective="ring"`.

---

## 3. Visual Inspection
- Inspected `frontend/design-evidence/gate7/settings-cursor-modes.png`:
  - `Pointer guide` displays all 3 options (`Off`, `Ring`, `Liquid`) cleanly with crisp contrast and active `layoutId` highlight transitioning smoothly.
- Inspected `frontend/design-evidence/gate7/landing-parallax-1440.png`:
  - Desktop `1440x900` dark hero renders layered parallax blobs, grid depth, `73%` `<Vessel>`, `₹2,500 = 10 work hours at ₹250/hour`, and floating ₹ coin cleanly with strong readability.

---

## 4. "Remove One Accessory" Critique
- **Accessory evaluated**: Adding a 4th trailing droplet to the `Liquid` cursor cluster or enabling `Liquid` cursor on cards/text blocks globally.
- **Decision**: Kept `Liquid` strictly as opt-in behind Settings (default `Ring`) with only 3 small trailing circles inside `.clar-goo-layer`, and automatically gated both `Liquid` cursor and T2 parallax off on coarse pointers, reduced motion, low memory, Save-Data, and FPS < 50. Adding more droplets or making `Liquid` the default would add visual noise and GPU cost without helping financial clarity.

---

## 5. Gate 7 Files Changed
- `frontend/contexts/SessionContext.tsx`
- `frontend/components/clar/pause-cursor.tsx`
- `frontend/app/settings/page.tsx`
- `frontend/components/atmosphere.tsx`
- `frontend/app/globals.css`
- `frontend/components/clar/hero-poster.tsx`
- `frontend/components/clar/landing-preview.tsx`
- `frontend/components/ui/button.tsx`
- `frontend/app/data-sources/page.tsx`
- `frontend/e2e/v2_gates.spec.ts`
- `frontend/design-evidence/gate7/settings-cursor-modes.png`
- `frontend/design-evidence/gate7/landing-parallax-1440.png`
- `frontend/design-evidence/GATE_7_REPORT.md`
