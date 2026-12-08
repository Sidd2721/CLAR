# Gate 1 — Font Verification (`U+20B9` & `tnum`)

**Status:** Complete (Gate 1 font audit)  
**Script:** [`scripts/frontend-v3/check_fonts.py`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/scripts/frontend-v3/check_fonts.py) (Appendix C2)  
**Environment:** `.venv` Python with `fonttools==4.65.0` and `brotli==1.2.1` (installed in `.venv` only, not global).

---

## 1. Summary Matrix (All 5 Theme Font Pairings)

Every `next/font/google` family splits glyphs across `unicode-range` subsets:
- ASCII digits (`0–9`) and GSUB `tnum` (when present) live in the **`latin`** subset.
- The Indian Rupee sign (`₹`, `U+20B9`) lives in the **`latin-ext`** subset (when supported by the typeface).

Therefore **all `next/font/google` calls MUST include `subsets: ['latin', 'latin-ext']`** (as [`frontend/app/layout.tsx`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/app/layout.tsx) already does for `Bricolage_Grotesque`, `Manrope`, and `Inter`), and every CSS font stack MUST end with `var(--font-inter), system-ui` per Spec Section 5.1.

| Theme | Role | Font Family | `U+20B9` (`₹`) in `latin-ext` | `tnum` in GSUB (`latin`) | Variable / Weight Ranges (Google `font-data.json`) | Gate 1 Verdict | Section 5.1 Action / Mitigation |
| :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- |
| **T1 Indigo Night** (default) | Display | **Bricolage Grotesque** | **PASS** (`True`) | **PASS** (`True`) | `wght` 200–800, `opsz` 12–96, `wdth` 75–100 | **PASS** | Load `subsets: ['latin', 'latin-ext']`; ends in `Inter, system-ui`. |
| **T1 Indigo Night** (default) | Body | **Inter** | **PASS** (`True`) | **PASS** (`True` in all 7 subsets) | `wght` 100–900, `opsz` 14–32 | **PASS** | Universal fallback for `₹` and `tnum` across all themes. |
| **T2 Ocean Ink** | Display | **Sora** | **FAIL** (`False` in all subsets) | **PASS** (`True`) | `wght` 100–800 | **FAILS `U+20B9`** | `₹` in Sora headings falls back via stack to `Inter` (or `DM Sans`). Verify visual match in Gate 2/3 screenshot. |
| **T2 Ocean Ink** | Body | **DM Sans** | **PASS** (`True`) | **FAIL** (`False` in all subsets) | `wght` 100–1000, `opsz` 9–40 | **FAILS `tnum`** | Digits in `DM Sans` have 9 distinct proportional `hmtx` advance widths (`342..656` UPEM) and no `tnum` GSUB table. Numeric/money elements (`.tabular-nums`) in Ocean Ink MUST use `Inter` first (or swap Ocean Ink body font to `Manrope`/`Inter` per Section 5.1). |
| **T3 Violet Dusk** | Display | **Outfit** | **FAIL** (`False` in all subsets) | **PASS** (`True`) | `wght` 100–900 | **FAILS `U+20B9`** | `₹` in Outfit headings falls back via stack to `Plus Jakarta Sans` / `Inter`. Verify visual match in Gate 2/3 screenshot. |
| **T3 Violet Dusk** | Body | **Plus Jakarta Sans** | **PASS** (`True`) | **PASS** (`True`) | `wght` 200–800 | **PASS** | Load `subsets: ['latin', 'latin-ext']`. |
| **T4 Graphite Ice** | Single | **Geist** | **PASS** (`True`) | **PASS** (`True`) | `wght` 100–900 | **PASS** | Available directly in `next/font/google` (`Geist` is in `font-data.json`). Load `subsets: ['latin', 'latin-ext']`. |
| **T5 Clarity Classic** | Single | **Manrope** | **PASS** (`True`) | **PASS** (`True`) | `wght` 200–800 | **PASS** | Load `subsets: ['latin', 'latin-ext']`. |

---

## 2. Check of Existing Built `.woff2` Files (`frontend/.next/static/media/`)

The current Next.js production build only bundles `Bricolage Grotesque`, `Inter`, and `Manrope` (from [`frontend/app/layout.tsx`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/app/layout.tsx)). Running:

```powershell
.venv\Scripts\python.exe -I scripts/frontend-v3/check_fonts.py (Get-ChildItem frontend\.next\static\media\*.woff2 | Select-Object -ExpandProperty FullName)
```

Produced:

```text
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\017d9bea37084d9b-s.p.a6d6de71.woff2 | rupee U+20B9: False | tnum: True
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\033400d475fad6b1-s.a188d1ff.woff2 | rupee U+20B9: False | tnum: False
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\1bffadaabf893a1e-s.p.7cd81963.woff2 | rupee U+20B9: True | tnum: True
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\26daee0352f50a5f-s.p.d9ee93eb.woff2 | rupee U+20B9: True | tnum: False
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\2bbe8d2671613f1f-s.76dcb0b2.woff2 | rupee U+20B9: False | tnum: True
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\2c55a0e60120577a-s.2a48534a.woff2 | rupee U+20B9: False | tnum: True
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\5476f68d60460930-s.c995e352.woff2 | rupee U+20B9: False | tnum: True
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\58c4895d0a0ef7cc-s.98651634.woff2 | rupee U+20B9: False | tnum: False
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\6ab0db14f70d8ed6-s.p.7d02fb04.woff2 | rupee U+20B9: True | tnum: False
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\83afe278b6a6bb3c-s.p.3a6ba036.woff2 | rupee U+20B9: False | tnum: True
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\9c72aa0f40e4eef8-s.18a48cbc.woff2 | rupee U+20B9: False | tnum: True
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\a342834df7752944-s.69d3b86e.woff2 | rupee U+20B9: False | tnum: False
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\a343f882a40d2cc9-s.p.07ce798a.woff2 | rupee U+20B9: False | tnum: True
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\ad66f9afd8947f86-s.7a40eb73.woff2 | rupee U+20B9: False | tnum: True
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\bfc7db5c00d21bc5-s.7c6c8c23.woff2 | rupee U+20B9: False | tnum: False
C:\Users\avadu\OneDrive\Desktop\CLAR\frontend\.next\static\media\d3fe2f289711ac3f-s.5cf2134c.woff2 | rupee U+20B9: False | tnum: False
```

Family mapping of the built `.woff2` files (inspected via font `name` table):
- `017d9bea...woff2` (`latin`), `26daee03...woff2` (`latin-ext`), `033400d4...woff2` (`vietnamese`) = **Bricolage Grotesque**
- `1bffadaa...woff2` (`latin-ext`), `83afe278...woff2` (`latin`), `2bbe8d26...`, `2c55a0e6...`, `5476f68d...`, `9c72aa0f...`, `ad66f9af...` = **Inter**
- `a343f882...woff2` (`latin`), `6ab0db14...woff2` (`latin-ext`), `58c4895d...`, `a342834d...`, `bfc7db5c...`, `d3fe2f28...` = **Manrope**

---

## 3. Check of All 8 Google Fonts (Including Unbuilt Themes T2, T3, T4)

Because `Sora`, `DM Sans`, `Outfit`, `Plus Jakarta Sans`, and `Geist` are not yet imported in [`frontend/app/layout.tsx`](file:///c:/Users/avadu/OneDrive/Desktop/CLAR/frontend/app/layout.tsx), all 8 font families were verified directly from Google Fonts CSS2 `.woff2` subsets (same source `next/font/google` downloads at build time, saved to scratch outside the repo) using `scripts/frontend-v3/check_fonts.py`:

```text
BricolageGrotesque__0__vietnamese.woff2 | rupee U+20B9: False | tnum: False
BricolageGrotesque__1__latin-ext.woff2  | rupee U+20B9: True  | tnum: False
BricolageGrotesque__2__latin.woff2      | rupee U+20B9: False | tnum: True
DMSans__0__latin-ext.woff2              | rupee U+20B9: True  | tnum: False
DMSans__1__latin.woff2                  | rupee U+20B9: False | tnum: False
Geist__0__cyrillic-ext.woff2            | rupee U+20B9: False | tnum: False
Geist__1__cyrillic.woff2                | rupee U+20B9: False | tnum: False
Geist__2__vietnamese.woff2              | rupee U+20B9: False | tnum: False
Geist__3__latin-ext.woff2               | rupee U+20B9: True  | tnum: False
Geist__4__latin.woff2                   | rupee U+20B9: False | tnum: True
Inter__0..4__*.woff2                    | rupee U+20B9: False | tnum: True
Inter__5__latin-ext.woff2               | rupee U+20B9: True  | tnum: True
Inter__6__latin.woff2                   | rupee U+20B9: False | tnum: True
Manrope__0..3__*.woff2                  | rupee U+20B9: False | tnum: False
Manrope__4__latin-ext.woff2             | rupee U+20B9: True  | tnum: False
Manrope__5__latin.woff2                 | rupee U+20B9: False | tnum: True
Outfit__0__latin-ext.woff2              | rupee U+20B9: False | tnum: False
Outfit__1__latin.woff2                  | rupee U+20B9: False | tnum: True
PlusJakartaSans__0__cyrillic-ext.woff2  | rupee U+20B9: False | tnum: False
PlusJakartaSans__1__vietnamese.woff2    | rupee U+20B9: False | tnum: False
PlusJakartaSans__2__latin-ext.woff2     | rupee U+20B9: True  | tnum: False
PlusJakartaSans__3__latin.woff2         | rupee U+20B9: False | tnum: True
Sora__0__latin-ext.woff2                | rupee U+20B9: False | tnum: False
Sora__1__latin.woff2                    | rupee U+20B9: False | tnum: True
```

### `hmtx` Digit Advance Widths (`latin` subset)

All 8 fonts use proportional default digits (`0`–`9`) when `tnum` is NOT active:
- `DM Sans` (no `tnum` in GSUB): `{'0': 656, '1': 342, '2': 589, '3': 598, '4': 614, '5': 606, '6': 624, '7': 538, '8': 604, '9': 624}` — `1` is nearly half the width of `0`, so count-up animations and aligned tables **will jitter** in `DM Sans`.
- All other 7 fonts (`Bricolage Grotesque`, `Inter`, `Sora`, `Outfit`, `Plus Jakarta Sans`, `Geist`, `Manrope`) have `tnum` in `GSUB` so `font-variant-numeric: tabular-nums` aligns digits cleanly.

---

## 4. Recommendations for Gate 2 (`next/font` & CSS Token Freeze)

1. **Always pass `subsets: ['latin', 'latin-ext']`** for every `next/font/google` import (`Bricolage_Grotesque`, `Inter`, `Sora`, `DM_Sans`, `Outfit`, `Plus_Jakarta_Sans`, `Geist`, `Manrope`) — otherwise `U+20B9` (`₹`) is omitted from the build.
2. **Preloading budget (Section 5.1):** Next.js `next/font` defaults `preload: true`, which would preload all 8 fonts on every page. Set `preload: true` only for `Inter` (shared fallback) and `Bricolage_Grotesque` (default T1 theme), and `preload: false` with `display: 'swap'` for T2–T5 fonts (`Sora`, `DM_Sans`, `Outfit`, `Plus_Jakarta_Sans`, `Geist`, `Manrope`) so unused themes do not bloat initial page load.
3. **Mandatory font-stack fallbacks (Section 5.1):**
   - Display stacks end with `var(--font-body), var(--font-inter), system-ui` (covers missing `U+20B9` in **Sora** and **Outfit**).
   - Numeric / money class (`.clar-num`, `font-variant-numeric: tabular-nums`): for **T2 Ocean Ink**, set `--font-num: var(--font-inter), system-ui` (or swap T2 body font from `DM Sans` to `Manrope` / `Inter`) because `DM Sans` lacks `tnum` in GSUB.
   - Re-run `scripts/frontend-v3/check_fonts.py frontend/.next/static/media/*.woff2` after Gate 2 updates `layout.tsx` and runs `npm run build`.
