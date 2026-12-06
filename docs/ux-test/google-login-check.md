# Google Sign-In Operator Checklist

CLAR uses runtime configuration (`/auth-config`, `force-dynamic`, `Cache-Control: no-store`) so production container builds read `NEXT_PUBLIC_GOOGLE_CLIENT_ID` without baking stale secrets into static HTML.

## Verification Steps

1. Confirm runtime config responds cleanly:
   - `GET /auth-config` returns HTTP `200` with `{"googleClientId": "<client-id>.apps.googleusercontent.com"}` and header `Cache-Control: no-store`.
   - Note: an older deployed build on Antideploy (`https://clar.antideploy.app/auth-config`) returned `404` during Gate 0; after redeploying this branch, re-run `node scripts/verify_live.mjs https://clar.antideploy.app`.
2. Google Cloud Console OAuth 2.0 Web Client checks:
   - Authorized JavaScript origins MUST include exact origin URLs:
     - `http://127.0.0.1:8000`
     - `http://localhost:8000`
     - `https://clar.antideploy.app`
   - Authorized redirect URIs (not strictly used for One Tap / GSI credential callback, keep clean).
3. Headers & CSP (set in `frontend/next.config.mjs`):
   - `Cross-Origin-Opener-Policy: same-origin-allow-popups`
   - `Content-Security-Policy` allows `https://accounts.google.com` in `script-src`, `frame-src`, `connect-src`, and `style-src`.
4. Real-browser verification (pending human confirmation):
   - Open `/login` in Chrome/Edge with third-party script blockers disabled -> confirm Google button renders (or falls back after 6s timeout if blocked) -> complete OAuth -> confirm `POST /api/auth/google` returns JWT and redirects to `/overview`.
