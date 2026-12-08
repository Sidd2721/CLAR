# CLAR Frontend v3 — Owner Sign-Off Checklist (Appendix D)

**Live local preview:** `http://127.0.0.1:8000` (branch `frontend-v3-liquid`)
**Artifacts:** [REPORT.md](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/docs/frontend-v3/REPORT.md) · [ROUTES.md](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/docs/frontend-v3/ROUTES.md) · `docs/frontend-v3/before/` · `docs/frontend-v3/after/` · `docs/frontend-v3/videos/`

---

## 1. Five Human Checks (Owner / Real Users)

1. **Aesthetic judgement per theme and mode (all 10 combinations)**
   - **Start:** Open `http://127.0.0.1:8000/design-system` or `http://127.0.0.1:8000/settings` (use the `ThemeDial` in the top bar or `/settings` to switch between **Indigo Night**, **Ocean Ink**, **Violet Dusk**, **Graphite Ice**, **Clarity Classic** × **Light / Dark**).
   - **Judge:**
     - Which theme should remain the default (currently **Indigo Night**)?
     - Does **Clarity Classic** pass your visual bar alongside the CVD contact sheet (`docs/frontend-v3/after/cvd-forced-colors-contact-sheet.png`)?
     - Do the liquid effects (`VerdictOrb`, `Vessel`, `TimeRibbon`, `GoldCoin`, `HeroScene`) feel distinctive without hurting reading or calm?

2. **Real mobile devices (iOS Safari & Android Chrome)**
   - **Start:** Connect your phone to the same LAN or tunnel to `http://<your-lan-ip>:8000/` and `http://<your-lan-ip>:8000/check`.
   - **Check:**
     - Animation smoothness & auto-selected tier on `/settings` (`Full` vs `Lite` on low-concurrency/low-memory phones).
     - Theme switch smoothness (`ThemeDial`), bottom nav safe-area insets on notched iOS devices, and virtual keyboard overlay behavior on `#amount` in `/check`.

3. **One real Google Sign-In end-to-end**
   - **Start:** Configure authorized JavaScript origins (`http://127.0.0.1:8000`, plus your production Antideploy origin) and OAuth consent screen in Google Cloud Console, then open `http://127.0.0.1:8000/login`.
   - **Check:** Click **Continue with Google**, complete OAuth consent, and verify redirect to `/overview` with your Google account session active. (Verify `GET http://127.0.0.1:8000/auth-config` returns your `googleClientId`.)

4. **Five-second test & 3 core tasks (with >= 5 people)**
   - **Five-second test:** Show `http://127.0.0.1:8000/` for 5 seconds and ask: *"What is this product?"* and *"What would you do first?"*
   - **Three tasks (record time & errors; optionally run 10-question SUS):**
     1. Run a first spend verdict on `http://127.0.0.1:8000/check` (e.g., `6000` in Shopping).
     2. Create an active goal on `http://127.0.0.1:8000/goals`.
     3. Export decision history CSV on `http://127.0.0.1:8000/history`.

5. **Automated baseline re-run (optional quick verification)**
   - Contrast & fonts:
     ```powershell
     cd frontend; npm run check:contrast
     python -I scripts/frontend-v3/check_fonts.py
     ```
   - Gate 7 Playwright suite:
     ```powershell
     cd frontend; npx playwright test e2e/v3_gates.spec.ts
     ```

---

## 2. Section 13 Decisions Still Open (Defaults Applied)

| # | Decision | Default Applied | Where to Change |
|---|---|---|---|
| 1 | **Default palette** | `indigo-night` (all 5 switchable) | `frontend/lib/theme.ts` (`DEFAULT_THEME`) |
| 2 | **Antideploy unlock** | Not deployed / not unlocked | Owner action in Antideploy dashboard before `ship` |
| 3 | **Pause cursor ring** | On by default for fine pointers in Tier `full` | Toggle in `/settings` or `ThemeDial`; default in `frontend/lib/effects-tier.ts` |
| 4 | **3D hero on `/login`** | **NO** (landing `/` only; `/login` uses CSS atmosphere + poster) | `frontend/app/login/page.tsx` |
| 5 | **Persona scoring effect** | Engine (`backend/engine.py`) does **not** alter score by persona; UI accurately describes persona as wording/presentation only | Frozen `backend/engine.py` (no change) |
| 6 | **Google Cloud Console & OAuth** | Code & `/auth-config` preserved; awaiting owner Console setup + 1 real login | Google Cloud Console + `frontend/.env.local` |
| 7 | **Clarity Classic theme** | Included & switchable; keep only if owner approves CVD contact sheet | `frontend/lib/theme.ts` (`THEMES`) |
