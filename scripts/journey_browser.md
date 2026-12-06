# CLAR Browser QA Checklist (Pass 2)

1. **Register & Canonical Check**
   - [ ] Register a new user through the registration form.
   - [ ] Check ₹6,000 (`shopping`, non-essential) with profile (`32,000` monthly, `200` hourly, `5,000` discretionary, `2,000` small spend) and active goal (`laptop`, `60,000` target, `20,000` saved, `5,000`/mo).
   - [ ] Verify AAA card shows `REFLECT` badge, `30.0 hours`, `+1.2` goal delay, `0.600 g` gold, and `7,280.45` 3y FD maturity.

2. **Outcome Persistence**
   - [ ] Tap **"Skip it"** on the decision card.
   - [ ] Navigate to `/history` (or `/dashboard`) and verify the `skipped` outcome appears.

3. **Goal Impact**
   - [ ] Create/switch an active goal and run a second check.
   - [ ] Verify the delay metric updates on the decision card.

4. **All 11 Routes & Console Health**
   - [ ] Visit all 11 routes and verify they render cleanly with zero console errors.

5. **Visual & Responsive Screenshots (`/tmp/qa_shots/`)**
   - [ ] `dark.png` (non-blank, no horizontal overflow)
   - [ ] `light.png` (non-blank, no horizontal overflow)
   - [ ] `mobile.png` (`390px` viewport, non-blank, no horizontal overflow)
