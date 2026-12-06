# CLAR Liquid — Human Verification & Acceptance Test Kit

Use this checklist for manual human testing on `http://127.0.0.1:8000` (started via `.\.venv\Scripts\python.exe -u scripts/start_clar.py`).  
Automated checks in Gates 0–8 cover build, contrast math, Chromium Playwright flows, Axe WCAG 2.1 AA scans, and WebKit goo-fallback checks; items below require human eyes, real assistive tech, real OAuth credentials, or physical devices and remain **UNVERIFIED** until a human completes them.

---

## 1. Real Google Sign-In Flow (UNVERIFIED — requires real Google OAuth client + human browser session)
- [ ] Confirm `GOOGLE_CLIENT_ID` / `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is configured in `.env` or `frontend/.env.local` and `GET /auth-config` returns the active `googleClientId` with `Cache-Control: no-store`.
- [ ] Open `http://127.0.0.1:8000/login` in a normal (non-incognito) desktop browser.
- [ ] Click **Continue with Google** (or One Tap / GSI button) and complete consent in the Google popup.
- [ ] Verify redirect to `/overview`, user avatar/name in header, and `POST /api/auth/google` succeeds without COOP/CORS console errors.
- [ ] Sign out and confirm `/overview`, `/goals`, `/insights` revert to `Sample data` previews.

## 2. Screen Reader Pass (UNVERIFIED — NVDA / JAWS / VoiceOver not executed)
- [ ] **NVDA (Windows + Chrome/Edge)** or **VoiceOver (macOS + Safari)**:
  - [ ] Navigate `/` with `H` / `Tab`: verify landmark regions (`header`, `main`, `nav`), skip link `"Skip to main content"`, and clear hero headline reading.
  - [ ] On `/check`: enter `2500`, choose a category using arrow keys inside the category group, submit **Check this spend**.
  - [ ] Verify focus lands on the result `h2` (`Looks fine` / `Think twice` / `Pause and reconsider`) and the polite `aria-live="polite"` summary announces verdict + main factor without duplicating the collapsed rules drawer.
  - [ ] Expand **Why we said this** and verify each rule sentence reads cleanly.
  - [ ] On `/insights`: toggle **Data table** and navigate rows/columns with table shortcuts (`Ctrl+Alt+Arrows` in NVDA/VO) to verify `<th>` headers announce properly.
  - [ ] On `/goals` and `/history`: trigger **Delete** and verify the inline `"Confirm delete"` / `"Cancel"` controls are announced without leaving the page.

## 3. Physical Mobile Touch & Viewport Pass (UNVERIFIED — real iOS Safari / Android Chrome not executed)
- [ ] **iPhone Safari (390px)** and **Android Chrome (360px / 412px)**:
  - [ ] Confirm `Check` and `Practice` appear first in the bottom navigation bar and the raised `Check` pill is never clipped or truncated.
  - [ ] Verify guest banner on `/check` stacks vertically (`Sign in to save checks` + `Practice`) with comfortable tap targets (`>= 44px`).
  - [ ] Confirm pointer ring / liquid cursor and desktop parallax stay disabled on touch (`pointer: coarse`).
  - [ ] On Safari iOS, check `/design-system` (in dev mode) and `/check` to confirm `<Vessel>` liquid levels render smoothly and `Goo` accents gracefully show plain pills.

## 4. Human Visual & Motion Comfort Check (Partially verified via screenshots; live feel UNVERIFIED)
- [ ] Switch **Light / Dark** and all **3 palettes** (`Indigo Night`, `Ocean Ink`, `Violet Dusk`) in `/settings`:
  - [ ] Verify selected palette/theme/cursor cards show a clear checkmark icon alongside border/fill.
  - [ ] Test **Pointer guide** modes (`Off` / `Ring` / `Liquid`): confirm `Ring` is default, `Liquid` renders smooth droplets around the pointer without obscuring inputs/buttons, and native OS cursor always remains visible.
- [ ] Navigate rapidly between `/`, `/check`, `/sandbox`, `/overview`, `/goals` to confirm the circular `clip-path` route transition (`L5`) never leaves a blank screen or flickering text.
- [ ] Enable OS **Reduce Motion** and verify all wave animations, route `clip-path` transitions, 3D tilt, and cursor/parallax disable immediately while keeping static liquid fill visible.

## 5. Browser Zoom 200% & 400% Live Inspection (Automated overflow check ran; human readability check UNVERIFIED)
- [ ] Set desktop browser zoom to **200%** and **400%** on `/`, `/check`, `/overview`, `/goals`, `/insights`, `/sandbox`.
- [ ] Verify zero horizontal scrollbar, no overlapping sticky bars, and readable `₹` amounts & labels.

## 6. Core Functional Smoke on Local Unified Host (`http://127.0.0.1:8000`)
- [ ] Run `GET /`, `GET /check`, `GET /api/health` -> all `200 OK`.
- [ ] Submit a guest check on `/check` (`₹500` against `₹15,000` flexible budget) -> verify fractional percentage shows `<1%` or `3.3%` rather than `0%`.
- [ ] Open `/sandbox` (Practice): verify `"Example, editable"` labels, adjust sliders, click **Apply this saving to a goal**, and confirm zero new entries appear in `/history`.
- [ ] Open `/data-sources`: verify `"Last checked:"` timestamp updates on **Refresh** and offline indicator appears if network is disabled in DevTools.
