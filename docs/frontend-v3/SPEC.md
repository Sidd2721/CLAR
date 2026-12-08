=== START OF AGENT PROMPT: CLAR "LIQUID MIDNIGHT" PREMIUM FRONTEND REDESIGN (MULTI-THEME) ===

You are a senior product designer plus front-end engineer with write access to the CLAR repository. Read this entire prompt before touching anything. It is self-contained. Where it says VERIFY, you must run or observe the thing and record evidence. Where you could not, you label the item UNVERIFIED. You never describe the result as "professional", "stunning", "premium", "smooth" or "easy to use" as if that were a verified fact; aesthetic quality is judged by the human owner from the screenshot and video package you produce.

Repo (Windows): c:\Users\avadu\OneDrive\Desktop\CLAR
Working branch: create and use `frontend-v3-liquid` from the current state. Never reset, clean, force-push or push anything without the owner's explicit say-so. The working tree already has uncommitted changes; do not discard them. Commit to your branch in small, labelled commits if the owner's git rules allow it; otherwise leave changes in the working tree and say so.

----------------------------------------------------------------
0. THE MISSION IN ONE PARAGRAPH
----------------------------------------------------------------
The current Next.js frontend ("The Pause" design: flat paper canvas, hairlines, almost no shadow, one muted teal, restrained motion) reads as unfinished and visually weak. Rebuild the visual layer of EVERY page into a premium, unmistakably distinctive fintech experience with these non-negotiable ingredients:
  1. A MULTI-THEME system: 5 named themes, each in light and dark (10 combinations), each with its own colour palette, font pairing, atmosphere and signature liquid behaviour, switchable at runtime without a flash and without a reload.
  2. A LIQUID visual language that is the product's signature: liquid navigation indicator, liquid buttons, liquid cursor, liquid verdict orb, liquid goal vessels, liquid page transitions, liquid glass surfaces, liquid charts and loaders.
  3. Depth and 3D: tinted real shadows, layered surfaces, CSS/SVG 3D objects everywhere they carry meaning (time slabs, gold coin, verdict orb), plus a WebGL hero scene on the landing page only, built last, with full fallbacks.
  4. A complete MOTION system: every interactive element has defined hover, press, focus, disabled, loading and success/error behaviour; every route has an entrance, an exit and one signature moment; mouse effects (magnetic, spotlight, tilt, liquid cursor, pointer parallax) are applied from one shared vocabulary.
  5. A cleaner, more structured layout on every page, applied to ALL routes (not only the landing page), with accessibility, performance and reduced-motion tiers enforced by gates.
Aesthetic quality carries the highest weight in this task, but it never overrides: contrast, legibility of money figures, keyboard access, reduced motion, honesty of financial figures, or the frozen files below.

----------------------------------------------------------------
1. HARD RULES (violating any of these fails the task)
----------------------------------------------------------------
1.1 FROZEN FILES. Do not modify, move, rename or delete: backend/reasoning/engine.py, backend/tests/test_api.py, backend/tests/test_engine.py, frontend/index.html (the v1 single-file UI), download/**. Backend edits generally are off-limits for this task. If you believe a backend change is required, STOP that line of work, write it up as a "Blocker report" (what, why, evidence, smallest proposed change) and continue with everything else.
1.2 NO BACKEND CONTRACT CHANGES. Use the existing API as it is (9 routers, all under /api). Do not invent fields. Theme and effects preferences are stored client-side only (cookie plus localStorage). Do not add them to the profile API.
1.3 NO DEPLOYMENT. Do not deploy, do not run anything against production, do not try to bypass the Antideploy free-tier limit (1 of 1 reached; the paid unlock is the owner's decision). Google sign-in: you may improve the login page visuals and keep the runtime /auth-config route working; real Google login stays UNVERIFIED until the owner does it once manually. Do not edit Google Cloud Console settings (you cannot) and do not fake a successful Google login.
1.4 PRIVACY-FIRST STAYS TRUE. No third-party runtime requests from the UI: fonts are self-hosted (next/font), no CDN scripts, no analytics, no remote images or textures, no tracking pixels. Every asset (fonts, shader code, textures, posters) ships from the app itself. Verify with a Playwright network log: list every host contacted on each route; the only allowed hosts are the app's own origin and, on /login only, Google's sign-in script when configured.
1.5 DETERMINISM AND HONESTY OF FIGURES. The UI never alters, rounds differently, re-computes or "improves" a number from the backend. Count-up animations must end on the exact backend value (money as integer paise converted for display only) and must show the final value immediately for assistive tech and for reduced motion. Example numbers shown on marketing screens are labelled as examples.
1.6 NO CELEBRATION, NO SCOLDING. No confetti, no fireworks, no shake, no red flashing, no "Bad choice!" language for any verdict or outcome. Verdicts are advisory. Essential expenses (5 of the 11 categories) must look calm and supportive, never alarming.
1.7 VERDICT COLOURS ARE SACRED. Green, amber and red mean ALLOW, WARN and REFLECT only. They are identical in meaning across all themes. No theme may use them as brand or decoration. Brand hues stay between cyan and violet (the one exception is the neutral Graphite theme). Gold appears only on the coin object and the gold-equivalent figure. Verdict meaning is never carried by colour alone: every verdict surface also has a distinct icon and its text label (see 5.3).
1.8 UI LABELS. The three verdicts are shown to users as "Looks fine" (ALLOW), "Think twice" (WARN), "Pause and reconsider" (REFLECT). Do not rename them. Copy is sentence case, plain verbs, active voice. See 8.9.
1.9 NO SCROLL HIJACKING, NO AUTO-PLAYING AUDIO, NO FULL-PAGE BLOCKING INTROS. Never delay a user's first interaction for an animation. Never hide the native cursor. Never trap focus outside dialogs.
1.10 EVIDENCE OR IT DID NOT HAPPEN. Every claim in your reports is backed by a command you ran, a file you can name, a screenshot path, or a measured number. Anything else is labelled UNVERIFIED. Do not write the final marker line unless every gate has real evidence (section 12).
1.11 DEPENDENCIES. Allowed without asking: motion (import from "motion/react"), clsx, and, for the hero scene only, one of: three + @react-three/fiber (version 9 for React 19; version 8 is not compatible with React 19) + @react-three/drei, OR the much smaller ogl. Choose the smaller bundle that still delivers the scene and justify with measured numbers. Anything else needs a one-line justification in your report (name, size, licence). No scroll-jacking libraries, no paid libraries, no libraries that phone home.
1.12 Do not install anything globally. Do not run destructive shell commands. Do not touch files outside the repository except to write screenshots/reports into a new folder `docs/frontend-v3/` inside the repo.

----------------------------------------------------------------
2. CONTEXT YOU MUST VERIFY (reported by earlier agents; do not trust blindly)
----------------------------------------------------------------
Product: CLAR, "Think Before You Spend". Privacy-first, deterministic pre-spend decision tool for Indian users. User enters an amount and category before buying; CLAR returns ALLOW / WARN / REFLECT with plain-English reasons, time cost in work hours, goal-delay impact, gold equivalent and FD equivalent. No bank access, no payments, no automatic tracking, no generative AI in the core decision, money stored as integer paise, strict per-user isolation. Framework "AAA": Awareness (cost in hours and income share), Alignment (goal impact), Alternatives (gold, FD, other uses).
Stack as reported: Next.js 16 App Router frontend (frontend/app, components in frontend/components/clar), about 19 routes (/, /login, /onboarding, /check, /overview, /goals, /history, /insights, /sandbox, /settings, /data-sources, /local-auth, /auth-config and others), FastAPI backend, SQLAlchemy, SQLite or PostgreSQL. Run backend from the repo root: `python -m uvicorn backend.main:app --port 8000` (running inside backend/ fails unless PYTHONPATH=..). Frontend: `next start` on :3000 or combined on :8000. Old background daemons predate recent changes: restart before any live testing.
Reported test state: engine tests 26/26; API tests 32/34 (two known engine-versus-test mismatches, not yours to fix); frontend tsc 0 errors, build exit 0; Playwright 15 e2e tests reported passing with 0 critical and 0 serious axe violations, but they were NOT re-run after the /auth-config change.
Canonical engine example for visual checks (amount 6000, income 32000, hourly 200, goal 60000 at 5000 a month): score 2.0, REFLECT, 30.0 hours, goal 8.0 to 9.2 months, gold 0.6 g, FD 3 years 7280.45. Use it as the demo scenario, labelled as an example.
Known open risk: GET / may serve the old v1 page instead of the Next app. If the owner judged the v1 page, "the frontend looks bad" may refer to the wrong UI. Gate 0 settles this with evidence before any design work.

----------------------------------------------------------------
3. SKILLS, TOOLS AND HOW TO USE THEM (use what you actually have; report what you did not)
----------------------------------------------------------------
3.1 Skills repo: https://github.com/anthropics/skills . If you can read it, load and follow these where they do not conflict with this prompt: skills/frontend-design (distinctive visual identity, typography, anti-template discipline), skills/webapp-testing (Playwright reconnaissance-then-action: load the page, wait for network idle, inspect, then act; capture screenshots and console logs), skills/web-artifacts-builder and skills/theme-factory (theme structuring ideas). If you cannot read them, say so; the frontend-design principles are restated in section 4 so you can proceed.
3.2 Figma. If Figma MCP tools are available, use them for the design record. Load the matching Figma skill before each class of call (use_figma requires the figma-use skill first; create_new_file requires figma-create-new-file first). Relevant Figma skills seen on the owner's connector: figma-use, figma-create-new-file, figma-generate-library (variables, components, theming), figma-generate-design (pages from code), figma-use-motion (animation on nodes), figma-3d-transforms (depth and perspective), figma-shaders (shader fills for liquid references), figma-implement-motion and figma-design-to-code (Figma to code), figma-code-connect. Start with `whoami`. The account inspected by the prompt author showed a Starter team plan with a "View" seat, which may prevent creating or editing files; that was only observed, not tested for writing. TEST it (create_new_file, then create_session, then a trivial use_figma write). If writing is blocked, record the exact error, do NOT keep retrying, and use the fallback in 3.3. Figma is timeboxed to roughly one quarter of the total effort and must never block the code work. Code is the source of truth.
   If writing works, build in this order: (a) a "Foundations" page: variables for colour, type, radius, shadow, spacing, motion durations, with the theme modes (Figma plan limits on the number of variable modes per collection are UNVERIFIED; if capped, build Indigo Night light/dark as modes and document the other four themes as token-table frames); (b) a "Components" page for the matrix in section 8.8; (c) key screens: Landing, Check with a result, Overview; (d) a "Liquid lab" page with reference frames for the verdict orb, nav pill and goal vessel (figma-shaders and figma-use-motion can approximate them). Record every node URL in your report.
3.3 Fallback design record (always build this, Figma or not): an in-app page /design-system (dev-only or hidden behind a flag, not linked from navigation) that renders every token, every theme x mode, every component state and every motion preset live. This page IS the design record and the test fixture for Gate 7.
3.4 Firecrawl (or any scraping tool) is allowed for external research if available, for example to check current browser support. The app itself never calls it.
3.5 Parallelism. After Gate 2 (design system frozen) you may split work across parallel lanes if your environment supports subagents or worktrees: Lane A hero routes (/, /login, /check with result), Lane B data pages (/overview, /goals, /history, /insights, /sandbox, /settings, /data-sources), Lane C liquid components and WebGL hero, Lane D test and verification harness. Lanes may not edit the design-system files after the freeze without a logged change request. Merge and re-run the full gate suite after merging.

----------------------------------------------------------------
4. DESIGN POINT OF VIEW (distinct, specific to CLAR, not a template)
----------------------------------------------------------------
Concept name: "Liquid Midnight". Calm, luminous, tactile. Money is made physical: it pours, it has depth, it takes time to earn. Three signature objects carry the identity, and they are the only "characters" in the product:
  - The Time Ribbon: day slabs (3D tiles) that represent work hours; a purchase "consumes" slabs. Direct visual form of the work-effort rule.
  - The Verdict Orb: a vessel of liquid whose level, motion and colour express the verdict. Calm for ALLOW, slow and heavier for WARN and REFLECT. Never aggressive.
  - The Gold Coin: a 3D coin with a liquid-gold sheen. Only for the gold equivalent.
Spend the boldness where it matters: one memorable thing per page (see 8.7), quiet and disciplined everywhere else. Apply the frontend-design discipline. In particular, do NOT fall back on these generic tells:
  - the SaaS-card kit (identical rounded cards, one radius everywhere, the same grey shadow under each, gradient washes as decoration). Use a deliberate radius scale (see 5.6), three surface tiers with different treatments, and shadows tinted by the theme.
  - tracked all-caps eyebrow labels above every heading; meta strings joined with middle dots; labels shaped "WORD - fragment"; a mono face for every small label; an arrow glyph appended to every button.
  - accenting a single word in a headline with a different colour or italic; numbered markers (01 / 02 / 03) unless the content really is a sequence (the AAA trio is not a sequence; do not number it).
  - fade-and-slide-up on every section and a hover lift on every card as the only motion idea.
  - warm cream plus terracotta, near-black plus acid green, broadsheet hairline layouts. (These are also already rejected by the owner for clashing with verdict colours.)
  Where this prompt pins a direction (liquid, depth, rich colour, 3D, effects on every tab), follow it exactly; the owner's brief wins.
Tension to resolve explicitly: the owner asked for "every moving effect" on every page, while good design spends motion with intent. Resolution you must implement: effects are a SYSTEM, not noise. (a) Universal micro-interaction vocabulary: every interactive element responds on hover, press and focus using the same four or five motion presets. (b) Every route gets a defined entrance, exit and exactly one orchestrated signature moment. (c) Ambient (non-user-triggered) motion is limited: slow atmosphere drift (transform only), the orb's idle surface, the hero scene. Nothing else loops. (d) Everything has Full, Lite and Off tiers (section 9.1). Report in the final summary which effects exist and where, as a table.

----------------------------------------------------------------
5. THEME SYSTEM (5 themes x light/dark = 10 combinations)
----------------------------------------------------------------
5.1 The five themes. Default is Indigo Night (owner decision still open; the switcher lets the owner try all five). Each theme has a colour palette (Appendix A, values measured), a font pairing, an atmosphere recipe and a signature liquid treatment:

  T1 Indigo Night (default). Gradient indigo to sky to teal. Fonts: Bricolage Grotesque (display) + Inter (body, tabular numerals). Atmosphere: deep-space indigo with slow aurora blobs; liquid is glassy and luminous. Mood: confident, modern.
  T2 Ocean Ink. Navy-teal with cyan light. Fonts: Sora (display) + DM Sans (body). Atmosphere: deep-water caustic light, wave-line horizon. Liquid: water, with visible surface waves on vessels. Mood: clear, calm, trustworthy.
  T3 Violet Dusk. Violet dusk with soft orchid light. Fonts: Outfit (display) + Plus Jakarta Sans (body). Atmosphere: twilight gradient with slow nebula blobs. Liquid: satin, viscous, slower. Mood: reflective, premium.
  T4 Graphite Ice. Neutral graphite with one electric blue. Font: Geist (one family for display and body). Atmosphere: almost monochrome, subtle grid and specular light. Liquid: mercury and chrome, lower saturation. Mood: sharp, professional, quiet. Brand hue exception to 1.7: neutral grey plus blue.
  T5 Clarity Classic. The original product-definition brand: navy ink with Clarity Teal. Font: Manrope (one family). Atmosphere: clean navy with a teal rim light. Liquid: teal-tinted glass. Mood: the original CLAR identity. RISK: teal sits next to the ALLOW green. This theme ships ONLY if the verdict-distinguishability test in Gate 7 passes (icons and labels distinct, colour-vision simulation reviewed). If it fails, move it to a "Legacy" state hidden from the switcher and say so in the report.
Font fallbacks: every stack ends in Inter, then system-ui. Each font MUST be verified (Gate 1): (a) its file contains the rupee sign U+20B9, checked with fontTools cmap (script in Appendix C); (b) it exposes tabular figures (tnum) in GSUB; (c) weight and axis ranges used actually exist. If a font fails (a) or (b), numerals and the rupee sign for that theme use Inter via font-family stack order (per-glyph fallback) and you report the visual mismatch with a screenshot, or swap the font for Manrope. Never ship a rupee sign that renders from a random system fallback. Fonts load through next/font (self-hosted). Only the active theme's fonts are preloaded; others load on demand when the theme is selected, with `display: swap`, and the swap must not shift layout (use size-adjust fallbacks via next/font where available). Measure CLS.
5.2 Mechanics (build exactly this, then adapt to the real codebase):
  - `<html data-theme="indigo-night" data-mode="dark" data-fx="full">`. Every colour, shadow, font and effect parameter is a CSS custom property set per `[data-theme][data-mode]`. Components reference only semantic tokens (e.g. --surface-panel, --ink-1, --brand-fill, --verdict-allow-fill), never raw hex.
  - No flash: set the three attributes on the server from a cookie (`clar_theme`, `clar_mode`, `clar_fx`) in the root layout, plus a tiny blocking inline script that, when no cookie exists, reads localStorage or `prefers-color-scheme` before first paint. Verify with a Playwright test that records the first screenshot at 0 ms and asserts no mismatch (hydration warning count 0 and no theme change after hydration).
  - `mode` options: light, dark, system. Default system. Each theme defines both.
  - Theme switch is itself a liquid moment: a circular reveal from the switcher's position using the View Transitions API (document.startViewTransition) with a clip-path expanding blob, colours crossfading underneath; fallback to a 200 ms crossfade of the surface variables when unsupported or when effects are Lite or Off. No layout shift; focus preserved.
  - ThemeSwitcher UI ("palette dial"): a compact liquid popover with five swatches (each swatch is a tiny liquid bubble in the theme's gradient) and a light/dark/system segmented control with a liquid sliding indicator, plus the Effects tier control (Full, Lite, Off) and a Cursor effects toggle. Reachable from the top bar on every page and from /settings. Fully keyboard operable with visible labels and roving focus. The selected theme name is announced politely to assistive tech.
  - Animatable gradients use registered custom properties (`@property --angle { syntax: "<angle>"; inherits: false; initial-value: 0deg }`) where supported, with a static fallback. Use `color-mix(in oklab, ...)` for tints and state colours where supported; provide fallbacks computed at build for older engines. Verify against the browser versions your Playwright runs.
  - Charts (Recharts) read their colours from the same tokens and re-render on theme change without remounting data.
5.3 Verdict tokens (identical meaning in all themes; Appendix A has measured text colours):
  ALLOW "Looks fine": icon = ring with check. WARN "Think twice": icon = triangle. REFLECT "Pause and reconsider": icon = two pause bars (on brand: it literally says "pause"). The orb's liquid motion differs by verdict so meaning never depends on hue alone.
  Light-mode text colours: allow #166534, warn #92400E, reflect #B91C1C. Dark-mode text colours: allow #4ADE80, warn #FB923C, reflect #FCA5A5. Decorative fills (the orb liquid, glows) may be brighter but must keep the same hue family, and never be used as text.
  Gold (#F2C14E family with a specular gradient) is a separate object colour. Gold and the dark-mode WARN orange are close in lightness (measured contrast between them about 1.35:1), so they must never sit next to each other without their icons and labels, and gold never appears as flat text.
5.4 Verdict glow: a soft verdict-coloured light behind the result at low opacity, transform/opacity only, with a Lite variant that is a static gradient.
5.5 Depth ladder (three tiers, treated differently, not just three greys): canvas (the atmosphere sits here), panel (default content surface), raised (interactive or focal). Light mode: real tinted shadows made from the theme's ink hue at low alpha, two-layer shadows (contact and ambient). Dark mode: inner top highlight line plus subtle outer glow instead of shadows. Glass surfaces (see 6.7) are limited to about 4 per viewport.
5.6 Radius scale with intent (not one radius everywhere): 6 (inputs, chips), 12 (panels), 20 (raised and featured), 28 (hero surfaces), full (pills, orbs, liquid controls). Document in tokens.
5.7 Type scale (clear, intentional; adjust per font by checking rendered screenshots): display 56/60, h1 40/44, h2 30/36, h3 22/28, body-lg 18/28, body 16/24, small 14/20, micro 12/16. Line length under 75 characters. Money figures use tabular numerals with a dedicated numeric style (slightly heavier, tighter tracking), the rupee sign matched in weight. No all-caps labels; use weight, size and colour for hierarchy.

----------------------------------------------------------------
6. THE LIQUID LANGUAGE (the signature; build as a reusable kit, not one-off effects)
----------------------------------------------------------------
Global rules for every liquid effect:
  - Shape and filter discipline. SVG "gooey" filters (feGaussianBlur followed by feColorMatrix that thresholds alpha) are only applied to SMALL elements (nav indicator, cursor droplets, switcher swatches, orb droplets; roughly under 400 x 120 CSS px, except the cursor canvas which follows the pointer and is about 160 px square). NEVER put text inside a filtered layer; labels are separate sibling layers above it. Filter ids are unique; if a filter's map or parameters change at runtime, change its id (Safari has been reported to cache SVG filter output by id).
  - Everything liquid has three tiers (section 9.1): Full, Lite (CSS only, no JS loops), Off (static shape). Build Lite first, then upgrade to Full.
  - One shared animation loop (7.9). No per-component requestAnimationFrame.
  - Every liquid object has a text alternative and never carries information the text does not.

6.1 Liquid navigation indicator. A glass-liquid blob sits behind the active destination and travels between destinations with a spring (motion layoutId), stretching along its travel axis in proportion to velocity and snapping back with slight overshoot; a short trailing droplet is the only part that goes through the goo filter. Labels and icons sit above and are never filtered. Hover: a soft liquid highlight follows the pointer inside the nav (spotlight via --mx/--my). Click: ripple. Desktop (>= 1024 px): left rail, collapsed to icons, expands on hover or focus. Mobile: bottom bar (5 primary items with Check as the centre action, a "More" sheet for the rest), safe-area insets respected, 44 px targets. Indicator is keyboard and screen-reader consistent: aria-current="page", visible focus ring distinct from the indicator.
6.2 Liquid buttons. Primary: themed gradient with sheen. Hover: a liquid fill expands from the point where the pointer entered (clip-path circle from --mx/--my, colour via color-mix), magnetic pull of at most 6 px toward the pointer. Press: scale 0.97 with a slight squash (x 1.02, y 0.96) and a ripple ring from the pointer position. Loading: the label collapses into a droplet that pulses; width does not change (no layout shift). Success: a neutral check, no celebration. Disabled: no motion, clear reason available to assistive tech. Secondary and ghost: animated gradient border sweep (registered angle property). Icon buttons: bubble press.
6.3 Inputs, selects, sliders, switches, checkboxes, chips. Focus: flowing gradient border (conic, animated via registered angle) plus a high-contrast focus ring that always meets 3:1. Amount input: large numeric field; shorthand (6k, 1.5L, 2cr) is parsed client-side for convenience only and the parsed value is ALWAYS echoed back ("Rs 6,000" with the rupee sign) before submit; the backend receives the plain amount in the format the API already expects (verify the format and the 422 shape before building). Sliders: droplet thumb that stretches with drag velocity; keyboard arrows and a numeric input alternative (WCAG 2.5.7). Switches: liquid knob with goo squash. Chips: selection fills like liquid. Essential categories carry a distinct, calm glyph and the word "Essential"; never a warning colour.
6.4 Liquid cursor (additive, never replaces the native cursor). Mounted once. Enabled only for `(pointer: fine)`, effects tier Full and Cursor effects on. Components: (a) a halo of about 28 px, translucent, following the pointer with a liquid spring; (b) up to 12 droplets in a small following canvas (about 160 px square, not full screen) drawn as metaballs through a goo threshold, emitted only when pointer speed exceeds a threshold, fading in about 400 ms; (c) states: over links, buttons and nav items the halo morphs into the target's rounded rectangle ("snaps" and magnetically pulls); over text inputs it fades to about 20 percent; pressed it squashes; over the Time Ribbon it stretches along drag direction; over the Verdict Orb it adds a ripple to the liquid surface; (d) it fades out on pointerleave and when the pointer is over cross-origin iframes (for example the Google button) and never intercepts pointer events (pointer-events: none), never covers a focus ring, and sits below dialogs' backdrops. It reads pointer position from one passive pointermove listener and avoids layout reads in the frame loop. Verify: no long tasks added, idle CPU near zero when the pointer is still, no listeners leaked across route changes.
6.5 Verdict Orb (the hero object of /check). A glass vessel (circle) with a specular rim and inner shadow, containing a liquid body made of two phase-shifted wave paths clipped to the circle. The liquid LEVEL encodes the verdict tier only (fixed levels, for example ALLOW about 40 percent, WARN about 62 percent, REFLECT about 80 percent). It must NOT encode the numeric engine score, which would invent a scale. Motion differs by verdict so meaning survives without colour: ALLOW gentle with a roughly 6 s wave period, WARN slower and slightly heavier (about 8 s), REFLECT slowest and weightiest (about 10 s); none of them shake, flash or alarm. Entrance: the liquid pours in (level rises with the liquid spring), a few droplets rise and settle, one ripple plays once. Pointer proximity tilts the surface slightly. Icon (check ring, triangle, pause bars) and the verdict label sit outside or over the orb with sufficient contrast. role="img" with an aria-label stating the verdict and reasons are in text next to it. Tiers: Full = animated waves plus pointer response; Lite = CSS wave translate loop only while visible; Off = static level.
6.6 Goal vessel. A capsule or tank showing saved versus target with a wave surface; on /check results, a ghost level (soft hatch) shows where the progress line would be if the purchase were funded from the goal, and the exact backend figures ("8.0 to 9.2 months" style, from the API) are printed next to it. Fill values are clamped 0 to 100 and animate with the liquid spring. Text alternative: "Rs 20,000 of Rs 60,000, 33 percent" style, from the API. Uses brand gradient, never verdict colours.
6.7 Liquid glass surfaces (limit about 4 per viewport). Tier A, all browsers: backdrop-filter blur and saturate, a 1 px inner highlight border built with a masked gradient, a specular sheen, and a tiny local noise grain (an inline SVG or a PNG under 4 KB). Tier B, Chromium only, Full tier only: edge refraction using an SVG displacement map. Known facts (researched, re-verify in your browsers): backdrop-filter with an SVG url() filter works in Chromium and does not work in Safari or Firefox; feDisplacementMap applied to an element's own content works across browsers but has size limits and Safari filter-caching quirks, so keep it on small decorative layers and never on text. Feature-detect and fall back to Tier A silently. Remember backdrop-filter creates a containing block for fixed-position descendants.
6.8 Liquid charts (Recharts). Area charts with a soft gradient and glow; hover shows a vertical liquid line with a droplet marker (spring) and a tooltip bubble that morphs between points; bars "pour" up with stagger at most 40 ms per bar and only the first 12 bars animate; line draws on first appearance only. Colours come from theme tokens. Every chart has a data-table alternative (toggle or visually hidden), keyboard-focusable points and a text summary. Reduced motion: draw instantly.
6.9 Loaders, skeletons, empty states, banners. Skeleton shimmer is a slow flowing gradient (transform only). Route loading is a thin droplet-line indicator at the top of the viewport, not a blocking overlay. Empty states are an empty vessel with one clear action and a plain sentence. Offline, 429, 422, 500, expired-token and partial-benchmark-failure states each have a calm banner or inline treatment that says what happened and what to do; they are not liquid and never apologise.
6.10 Atmosphere per route (persistent layer behind content, crossfades between routes). Named atmospheres: night (landing), split (login), focus (check), dual (result), horizon (overview), quiet (goals, history), chart (insights), blueprint (sandbox, labelled Practice), calm (settings, data-sources). Each is at most three soft radial-gradient blobs plus static grain, parameterised by the active theme's hues. Blobs drift with slow transform-only loops (60 to 120 s) and parallax with the pointer by at most 12 px. Do NOT use CSS blur filters on large layers (use soft gradients instead). The layer is fixed, contained, pointer-events none, and tested for scroll jank. Lite: static gradients. Off: flat canvas.
6.11 WebGL hero scene (landing page only; build LAST; hard fallbacks). Concept: a liquid-gold coin (or droplet) hovering above a slowly undulating surface in the active theme's hues, responding to pointer parallax and a click ripple. Implementation choice per 1.11. Rules: loaded after first paint and idle through a client component with dynamic import and ssr disabled, never in the critical path; a pre-rendered local poster image per theme (target under 80 KB each, produced by you from the live scene via Playwright) is the LCP element so LCP never waits on WebGL; device pixel ratio capped at 1.5; paused when off-screen (IntersectionObserver) or when the tab is hidden; WebGL context-loss handler returns to the poster; disposed on unmount. Poster only (no live scene) when: WebGL missing, prefers-reduced-motion, saveData, low memory or few cores, coarse pointer with a small screen, or effects tier Lite or Off. If you use three with @react-three/fiber, use major version 9 with React 19 and add "three" to transpilePackages if the build requires it. Report the hero chunk size and measured frame times. Owner decision, default applied: hero scene on the landing page only; the login page gets the CSS atmosphere plus the static poster.

----------------------------------------------------------------
7. MOTION AND MOUSE SYSTEM
----------------------------------------------------------------
7.1 Tokens (starting values; tune by eye in /design-system, then freeze). Durations: instant 90 ms, fast 160, base 240, slow 420, scene 700. Easings: standard cubic-bezier(0.2, 0, 0, 1), expressive cubic-bezier(0.16, 1, 0.3, 1). Springs: snappy {stiffness 520, damping 38}, soft {260, 28}, liquid {170, 18, mass 1.1} (slight overshoot), heavy {120, 22}. Animate only transform and opacity, plus clip-path and registered custom properties where proven cheap. Do not animate width, height, top, left or blurred box-shadow; fake shadow changes by fading a pseudo-element. Use the `motion` package (import from "motion/react"; in Server Components use the client entry). Remove conflicting Tailwind transition-* utilities from elements that motion animates, if Tailwind is present.
7.2 Route transitions. Primary mechanism: React's ViewTransition with Next.js 16. Read the installed docs first (they ship inside the package for recent versions, for example node_modules/next/dist/docs/01-app/02-guides/view-transitions.md; otherwise nextjs.org docs). Facts gathered by the prompt author from those docs (re-verify against the installed version): ViewTransition is imported from "react"; the experimental.viewTransition flag in next.config enables Next's integration; the transitionTypes prop on next/link shipped in Next 16.2.0; the React integration relies on View Transitions features available in Chromium 125+ and recent Safari and Firefox, behaviour may differ in Safari, and where unsupported, navigation works without the animation. Design: direction-aware (forward = liquid wipe from the click origin; back = reverse; moving between primary tabs = shared-element nav indicator slide plus content crossfade); at most 420 ms; never blocks input; interrupted navigations resolve cleanly. Fallback for unsupported engines and Lite: a short entrance via template.tsx. Do not rely on AnimatePresence exit animations for route exit (they have been reported to be unreliable with App Router soft navigation); test and record what actually works.
7.3 The interaction vocabulary (every interactive element uses these and nothing else):
  - lift: translateY(-2px) and shadow tier up (clickable cards only), 160 ms.
  - glow-follow: radial spotlight at the pointer (--mx, --my written by one delegated pointer handler to the hovered element only).
  - magnet: translate toward the pointer by at most 6 px (buttons, nav items, theme swatches).
  - tilt: perspective(900px) with rotateX/rotateY of at most 6 degrees and a gloss that follows; ONLY on three element kinds: the verdict card, the coin, and one featured stat tile per page. Never on every card.
  - press: scale 0.97, slight squash, ripple ring.
  - focus: :focus-visible ring 2 px with 2 px offset, at least 3:1 against both sides, plus a soft glow; never removed.
7.4 Mouse effects inventory: liquid cursor (6.4); spotlight borders on panels (glow-follow); magnetic buttons; tilt (3 kinds); pointer parallax on atmosphere and hero (at most 12 px); Time Ribbon scrubber (drag with inertia, snaps to slabs, arrows and +/- buttons as keyboard alternative); ripple on press for every interactive element; theme-coloured text selection. Touch devices: no hover effects, only press feedback.
7.5 Number motion. Headline figures count up with a spring (at most 700 ms) using tabular numerals so digits do not jitter; the final value equals the backend value exactly and is present in the DOM immediately for assistive tech; reduced motion shows the final value at once.
7.6 Lists, layout, overlays. Stagger at most 40 ms per item, capped at 8 items (the rest appear instantly). Layout animations for filter and reorder only on visible rows (first 12); long lists use content-visibility. Accordions animate with the grid-template-rows 0fr to 1fr technique. Dialogs and drawers spring from the trigger's position (transform-origin from the trigger rect) with correct focus trapping and restoration; backdrops fade. Toasts slide in with a small liquid bubble; announced politely.
7.7 Scroll. Scroll-linked effects use CSS scroll-driven animations where supported or IntersectionObserver; header condenses on scroll; each section's "orchestrated moment" plays once. No parallax on body text, no scroll snapping hijack, no wheel interception.
7.8 Reduced motion. `prefers-reduced-motion: reduce` forces tier Off: opacity crossfades of at most 150 ms or instant changes, no cursor effects, no drift, static orb, poster for the hero. The in-app Effects control (Full, Lite, Off) also exists. Test with Playwright's reducedMotion setting.
7.9 One scheduler. A single module owns requestAnimationFrame (register and unregister callbacks), pauses when document.hidden, and is the only place the frame loop runs. Pointer listeners are passive. No getBoundingClientRect in the frame loop (cache with ResizeObserver).

----------------------------------------------------------------
8. PAGES, LAYOUT AND COMPONENTS (apply to EVERY route)
----------------------------------------------------------------
8.1 App shell. Landmarks (header, nav, main, footer), skip link, one h1 per page, document.title per route, focus moved to the page h1 after navigation (announce route change politely). Desktop: left liquid rail plus a slim top utility bar (page title, theme dial, account menu). Mobile: top utility bar plus bottom nav. Content max width about 1200 px with a clear 12-column grid, an 8 px spacing scale, and generous vertical rhythm; sections are distinguished by surface tier and spacing rather than by boxing everything in cards. Page header pattern: title, one-line purpose, primary action.
8.2 Route inventory rule. Do not trust the list of routes in this prompt. Run a directory listing of frontend/app for every page.tsx and route.ts, write the inventory into docs/frontend-v3/ROUTES.md (route, purpose, auth required, data source, atmosphere, signature moment, status) and treat every page as in scope. /auth-config is a route handler with no UI: leave its behaviour intact.
8.3 Landing (/). First impression is the most characteristic thing in CLAR's world: a LIVE check. Hero left: a short, plain headline about checking before spending; amount input (with shorthand echo), category chips, one primary action; result appears inline as the Verdict Orb with its verdict label and one sentence, powered by POST /api/simulate/guest (stateless, rate-limited, no database writes; verify the limit and handle 429 gracefully). Hero right/back: the WebGL coin scene (6.11) with its poster. Example values are labelled "Example". First verdict reachable in at most 6 interactions and about 20 seconds with no sign-up. Below the hero: the AAA framework as three physical, interactive demos (Time Ribbon for Awareness, goal vessel for Alignment, coin plus FD curve for Alternatives), each reacting to the same amount; a privacy section stating what CLAR never does (no bank access, no payments, no automatic tracking, no generative AI in the decision) with a restrained visual; benchmark honesty (sources, dates); footer with links. Do not number the AAA trio. Do not claim features that do not exist.
8.4 Login (/login) and /local-auth. Split layout: brand atmosphere on one side, the form on the other (stacked on mobile). Email and password, "Try without an account" (guest), and Google sign-in. Keep the Google button as Google's own rendered button inside a styled well (Google's branding rules apply); choose its theme variant by mode. If /auth-config reports Google unconfigured (or the backend returns 503), show a calm, explicit disabled state with a one-sentence reason instead of an error or a blank gap. Preserve the draft recovery and 401 behaviour that exists. Inspect /local-auth to learn its purpose, then apply the same system.
8.5 Onboarding (/onboarding). Stepper expressed as a liquid vessel that fills per step; every step optional; inputs from 6.3; persona choice written as presentation only. KNOWN UNKNOWN: verify in the code whether persona changes the engine score (the UI claims wording only; an earlier engine version applied a 1.5 multiplier for the "senior" persona). Do not change the engine. If persona does affect scoring, report it as a finding and make sure no UI text claims otherwise.
8.6 Check and result (/check). The most important screen. Input panel (amount, category chips from GET /api/categories, 11 categories with 5 essential, optional fields as the existing UI already has) and the result region side by side at >= 1024 px, stacked on mobile; the result arrives with a single orchestrated moment: the orb pours in, then the three AAA panels settle in order (Awareness, Alignment, Alternatives) with short staggers. Composition: (1) Verdict Orb, verdict label, one to two plain sentences of reasons from the engine's own text. (2) Awareness: exact work hours from the API and income share, with the Time Ribbon: slabs are an illustration whose assumption is printed (for example "shown as 8-hour working days"); hours remain the exact API number and nothing derived is presented as a backend figure. (3) Alignment: goal vessel with ghost level and the API's goal-delay figures. (4) Alternatives: gold equivalent on the 3D coin (value from the API, plus source and freshness from the benchmarks endpoints) and FD illustration (label it illustrative, with its assumptions), plus other uses if the API returns them. (5) Actions: record the outcome using the existing flows only (do not invent new ones); neutral confirmations, no celebration. Essential expenses: calm, supportive treatment (no red, a plain sentence acknowledging necessity if the API provides one; otherwise do not invent copy that implies engine behaviour). Tilt only on the verdict card and the coin.
8.7 Data pages. For each, define layout, atmosphere, signature moment, empty state, loading, error, and mouse effects; reuse the kit.
  - /overview (horizon): stat tiles with count-up (one featured tile tilts); weekly activity as a liquid area chart; goal vessel; one insight card; recent decisions list; first-use empty state invites the first check.
  - /goals (quiet): one large vessel for the single active goal, an impact explorer (slider with droplet thumb calling /{id}/impact), create/edit/delete dialogs with spring-from-trigger.
  - /history (quiet): filter chips, list with liquid hover, shared-element transition from a row to its detail (/{id}), outcome chips, CSV export with a liquid progress state, delete confirmation dialog; totals are the API's uncapped total (never the length of the loaded array).
  - /insights (chart): month stepper (YYYY-MM) with a liquid indicator sliding between months, charts that morph between months, honest empty month state.
  - /sandbox, labelled Practice (blueprint atmosphere): droplet sliders; stateless compute updates live (debounced); clear label that practice changes nothing in history; save and list and delete per the existing API.
  - /settings (calm): the palette dial and effects controls as the signature, persona, privacy (export and delete with the existing logic and strong confirmation), account.
  - /data-sources (calm): benchmark cards (gold, FD, time-cost, alternatives, festivals, currency, sources) each with source and a freshness indicator (date shown in text; colour never the only signal), partial failure handled per card.
  - Every other route found in 8.2: same recipe, documented in ROUTES.md.
  Signature moment table (exactly one orchestrated moment per page; list the realised table in your report): Landing = live check plus coin scene; Login = atmosphere crossfade and form assembling once; Onboarding = vessel fill per step; Check = orb pours then AAA panels settle; Overview = count-up plus chart draw; Goals = vessel fill with ghost; History = row to detail shared element; Insights = month indicator slide and chart morph; Sandbox = droplet sliders reshaping the chart live; Settings = liquid theme reveal; Data sources = freshness ripple on first entrance.
8.8 Component x state matrix (build all; every cell must be rendered in /design-system and screenshotted). Components: Button (primary, secondary, ghost, destructive, icon), Link, Nav rail, Bottom bar, Tabs, Segmented control, Chip and filter chip, Text input, Amount input, Select, Slider, Switch, Checkbox, Radio, Tooltip, Popover, Dialog, Drawer and sheet, Toast, Banner (offline, rate-limit, error, info), Card tiers (panel, raised, glass), Stat tile, Verdict badge, Verdict Orb, Time Ribbon, Goal vessel, Coin, FD curve, Charts, List row and table row, Empty state, Skeleton, Progress, Stepper, Avatar and account menu, Theme dial, Effects control, Cursor layer, Atmosphere layer, Page transition. States: default, hover, focus-visible, pressed, disabled, loading, error, success (neutral), reduced-motion, tiers Full/Lite/Off. Themes: all 10 combinations.
8.9 Copy rules (UX writing). Name things in users' words; sentence case; active voice; a button names exactly what happens, and the same action keeps the same name through the flow (the button, its toast and its history entry use the same verb). Errors say what happened and how to fix it and never apologise; empty states invite one action; no marketing superlatives; no exclamation marks; no "AI-powered" claims (the decision is deterministic). Verdict labels are fixed: Looks fine, Think twice, Pause and reconsider. Money: rupee sign, Indian digit grouping consistent with the existing app, tabular figures. Example data always labelled "Example". Do not change existing copy that carries meaning from the backend (reasons text) other than layout.

----------------------------------------------------------------
9. EFFECT TIERS, PERFORMANCE, ACCESSIBILITY, BROWSERS
----------------------------------------------------------------
9.1 Tiers (cookie `clar_fx` = full | lite | off; auto when unset):
  Full: liquid cursor, magnetic, tilt, atmosphere drift and pointer parallax, WebGL hero (when allowed), Tier B glass (Chromium), view-transition liquid wipes, orb waves with pointer response.
  Lite: no cursor effects, no magnetic or tilt, no WebGL (poster), atmosphere static, orb CSS waves, simple crossfade transitions, hover glow and press feedback kept.
  Off: only instant state changes and focus rings.
  Auto-selection: Off when prefers-reduced-motion is set; Lite when saveData, deviceMemory (if available) <= 4, hardwareConcurrency <= 4, or a coarse pointer on a small screen; otherwise Full. Adaptive downgrade: if the median frame time over 90 consecutive animated frames exceeds 24 ms, drop one tier for the session (silently; the Settings control shows the active tier). Manual override always wins and is stored.
9.2 Performance targets (starting points, not facts: measure, report, let the owner decide). Mobile-preset Lighthouse LCP at or under 2.5 s, INP at or under 200 ms, CLS at or under 0.1 on the landing, check and overview routes; p95 frame time at or under 20 ms on desktop Full and at or under 33 ms on mobile Lite during the signature moments; the WebGL chunk is lazy and excluded from the initial bundle; report initial JS size per key route before and after (gzip). Measure frames with an in-page sampler on /design-system plus Playwright CDP tracing; record the machine and throttling used. Real-device numbers are UNVERIFIED unless taken on a device.
9.3 Accessibility (WCAG 2.2 AA). Run the contrast script (Appendix C) for all 10 theme/mode combinations after any colour change; axe with zero critical and zero serious violations on every route in both modes and at least three themes (all five before sign-off); keyboard-only completion of the core journey (landing check, login, /check, goals CRUD, history delete, settings); visible focus always; focus not obscured by sticky bars; target size at least 24 px (44 px for primary touch targets); dragging alternatives for sliders and the Time Ribbon; no information by colour or motion alone; charts with table alternatives; 200 percent zoom and 320 px reflow without horizontal scroll; text-spacing override test; Windows forced-colors sanity via Playwright forcedColors "active" (borders and the orb outline stay visible); screen-reader names for orb, vessel, ribbon and coin; the result is announced politely exactly once. Colour-vision check: render the three verdicts in all themes under protanopia, deuteranopia and tritanopia simulations and confirm icon and label distinguish them; attach the contact sheet.
9.4 Browsers. Playwright on Chromium, Firefox and WebKit for layout, tier fallbacks and theme switching. Real iOS Safari and Android Chrome are UNVERIFIED unless run on devices; list them under human tests.

----------------------------------------------------------------
10. EXECUTION PLAN AND GATES (breadth first, then polish; each gate needs evidence)
----------------------------------------------------------------
Speed rule: ship the whole system at Lite quality across all routes first, then upgrade to Full. Do not perfect one page while others stay on the old design. Create the task list below as your working checklist and mark items only when their evidence exists.

GATE 0. Reconnaissance and the "before" record (do this before any design work).
  a) Start backend and frontend fresh (kill stale daemons). Record exactly what GET / serves locally: the v1 single-file page or the Next.js app (evidence: response markers, a screenshot, and the route handler or rewrite responsible). State plainly which UI the owner has been judging.
  b) Record versions: node, npm, next, react, react-dom, motion (if present), tailwind (if present), recharts, playwright. Read the installed Next view-transitions docs (7.2).
  c) Enumerate every route (8.2) into docs/frontend-v3/ROUTES.md.
  d) Run the baselines and record results unchanged: backend engine tests, backend API tests (expect 32/34 with the two known mismatches; do not fix), frontend tsc, frontend build, and the existing 15 Playwright e2e tests (they were not re-run after the /auth-config change; a failure there is a finding, not yours to hide).
  e) Before-gallery: screenshot every route at 320, 768 and 1280 px wide, light and dark where the current app supports both, into docs/frontend-v3/before/. Also capture current Lighthouse (mobile preset) numbers for /, /check, /overview if Lighthouse is available.
  f) Write a defect list from what the screenshots and code show (each item with a screenshot or file reference).
GATE 1. Foundations verified: all five font pairings pass the rupee and tnum checks (script in Appendix C; remember next/font must include the latin-ext subset so U+20B9 is present); the contrast script passes for all 10 theme/mode combinations; tokens exist as CSS custom properties per [data-theme][data-mode].
GATE 2. Design system frozen: tokens, theme provider with no flash (cookie plus inline script), five themes x light/dark, font loading strategy, motion tokens and springs, the single scheduler, effect tiers (auto plus manual plus adaptive), atmosphere layer, interaction vocabulary utilities, and the /design-system page. If Figma is writable: Foundations page built from the same tokens and linked in the report. After this gate, changes to tokens need a logged change request.
GATE 3. Liquid kit built and tiered: nav indicator, buttons, inputs, sliders, switches, chips, orb, goal vessel, Time Ribbon, coin (CSS/SVG 3D), liquid glass tiers, charts, loaders and empty states, theme dial, cursor layer. Each rendered in /design-system for every state in 8.8 and all 10 combinations, with tier Full, Lite and Off proven.
GATE 4. Hero routes complete: /, /login (and /local-auth), /check with a full result, plus route transitions (7.2) and the app shell (8.1).
GATE 5. All remaining routes migrated, with their signature moments and empty/loading/error states (8.7), and ROUTES.md showing status "done" with evidence per route.
GATE 6. WebGL hero scene and per-theme posters (6.11), built last. If the budgets in 9.2 cannot be met, ship poster-only and report why with numbers.
GATE 7. Verification suite (section 11) green or honestly reported, including the colour-vision and forced-colors checks and the network host audit.
GATE 8. Human sign-off package (Appendix D) and the final report (section 12).

----------------------------------------------------------------
11. VERIFICATION (what to run; record command, output, and file paths)
----------------------------------------------------------------
Automated (add as Playwright specs under the frontend's existing e2e folder, plus scripts under scripts/frontend-v3/; keep existing tests intact):
  1. TypeScript: `tsc --noEmit` with 0 errors. Build: production build exit 0. Lint if configured.
  2. Existing 15 e2e tests re-run and passing (or each failure explained).
  3. Theme matrix: for each of 5 themes x light/dark, load /design-system and key routes, assert data-theme/data-mode, assert the computed text and background colours for ten semantic tokens match Appendix A, take screenshots.
  4. No-flash test: cold load with a cookie set to each theme and mode; assert the first paint already has the right attributes and that hydration logs no mismatch warnings; also test with no cookie and system dark mode.
  5. Tier tests: emulate reduced motion (expect tier off, no cursor layer, no running animations other than allowed), force `clar_fx=lite` and `off`, and verify that the hero shows the poster and not a canvas; verify that disabling WebGL (launch flag) falls back to the poster without console errors.
  6. Contrast: run the script in Appendix C and attach its output. Also run axe on every route in both modes at three themes during development and all five before sign-off: zero critical and zero serious.
  7. Keyboard journey test and visible-focus assertion on every interactive component in /design-system.
  8. Network host audit: record every request host per route; fail on anything other than the app origin (and Google's script on /login when configured).
  9. Performance: in-page frame sampler and CDP tracing for the signature moments; Lighthouse mobile preset for /, /check, /overview before versus after; bundle size report (gzip) per key route before and after; hero chunk size.
  10. Forced colors and colour-vision simulations (9.3) with a contact sheet saved to docs/frontend-v3/after/.
  11. Cross-browser: Playwright Chromium, Firefox, WebKit runs of theme switching, route transitions (animated or gracefully not), and the check journey; list differences observed.
  12. Data honesty tests: for the canonical example, assert that the DOM shows exactly 30.0 hours, goal 8.0 to 9.2 months, gold 0.6 g and FD 7280.45 style values from the API, and that count-up ends on those exact values; history total equals the API's uncapped total (the earlier uncapped 25-decision test).
  13. Memory and listener hygiene: navigate across all routes 30 times and confirm the number of active listeners and animation frames does not grow (report how you measured).
Manual or UNVERIFIED unless you actually do them: real Google login, real iOS Safari and Android Chrome, human usability tests, subjective aesthetic judgement, real-device frame rates.
When something fails: fix it, re-run, and keep both outputs. If you must leave something failing, say so at the top of your report.

----------------------------------------------------------------
12. REPORT FORMAT AND FINAL MARKER
----------------------------------------------------------------
Write docs/frontend-v3/REPORT.md and also print its summary in your final message. Use this structure:
  - Summary in five lines or fewer: what changed, what is verified, what is not.
  - Per gate (0 to 8): Status (done / partial / blocked) | Evidence (commands with outputs, file paths, screenshot paths, numbers) | UNVERIFIED items | Deviations from this prompt and why.
  - Effects table: every effect, where it appears, tiers it exists in, how it degrades.
  - Theme table: for each of the 10 combinations, the measured contrast result, font check result, and screenshot paths.
  - Defects found in Gate 0 and their resolution.
  - Findings outside scope (persona scoring, backend issues, test mismatches, anything surprising), with no fixes applied to frozen files.
  - Blocker reports, if any.
  - Dependency list with sizes and licences, and the bundle size delta.
  - Figma: file URLs and what each contains, or the exact error that blocked writing.
  - Owner decisions still open (section 13), restated.
Final marker: print the exact line <!-- GOAL_COMPLETE --> as the last line of your final message ONLY when every one of Gates 0 to 8 has real evidence in the report and no gate is marked partial or blocked. Otherwise do not print it; end instead with a plain list of what remains.

----------------------------------------------------------------
13. DECISIONS THE OWNER STILL OWES (defaults applied so you are not blocked; make each easy to change)
----------------------------------------------------------------
  1. Default palette: Indigo Night is the default; all five are switchable (one constant in the theme config).
  2. Antideploy unlock: not your decision; do not deploy.
  3. Pause cursor ring: the liquid cursor is on by default for fine pointers in tier Full, with a Cursor effects toggle in Settings and in the palette dial.
  4. 3D hero on the login page: default NO (landing only); login uses CSS atmosphere plus the poster.
  5. Persona scoring effect: report what the code does; change nothing in the engine; make sure the UI never claims otherwise.
  6. Google Cloud Console steps and one real Google login: the owner's manual actions; you only keep the login page and /auth-config behaving and verified as far as automation allows.
  7. Clarity Classic theme ships only if the colour-vision distinguishability check passes (5.1).

=== END OF AGENT PROMPT BODY (appendices follow) ===

----------------------------------------------------------------
APPENDIX A. THEME TOKENS (text/surface values MEASURED by the prompt author with the script in Appendix C: 21 WCAG checks per combination, 210 in total, 0 failures at the time of writing)
----------------------------------------------------------------
Token meanings: canvas = page background under the atmosphere; panel = default content surface; raised = focal or interactive surface; ink = primary text; ink2 = secondary text; ink3 = muted text; brandtext = brand-coloured text and links; brandbtn = filled primary button background; btntext = text on brandbtn; inputborder = form-control border (3:1 against panel).
Gradients below are decorative brand fills and atmosphere hues: they were NOT contrast-measured. Never put essential text in gradient text without a measured solid fallback. Hairline dividers and decorative borders are yours to choose per theme; they are exempt from 3:1 only if purely decorative (form controls use inputborder).
Checks run per combination: ink/canvas 4.5, ink2/panel 4.5, ink3/panel 4.5, ink3/raised 4.5, brandtext/panel 4.5, brandtext/canvas 4.5, btntext/brandbtn 4.5, brandbtn against panel 3.0, inputborder/panel 3.0, and each verdict text colour on panel and raised, plain and on its tint (10 percent in light, 16 percent in dark), 4.5.

Indigo Night
  fonts: Bricolage Grotesque (display) + Inter (body)
  brand gradient: #4F46E5 > #0EA5E9 > #14B8A6
  light: canvas=#F5F7FB  panel=#FFFFFF  raised=#FFFFFF  ink=#0C1226  ink2=#3B4560  ink3=#566080  brandtext=#4F46E5  brandbtn=#4F46E5  btntext=#FFFFFF  inputborder=#7C86A6
  dark: canvas=#060A17  panel=#0E1530  raised=#151D3F  ink=#EEF2FF  ink2=#B6BFDD  ink3=#8F99BD  brandtext=#A5B4FC  brandbtn=#818CF8  btntext=#060A17  inputborder=#5A6590

Ocean Ink
  fonts: Sora (display) + DM Sans (body)
  brand gradient: #155E75 > #22D3EE > #818CF8
  light: canvas=#F2F8FA  panel=#FFFFFF  raised=#FFFFFF  ink=#08202B  ink2=#2F4A58  ink3=#4E6877  brandtext=#0E7490  brandbtn=#0E7490  btntext=#FFFFFF  inputborder=#6F8E9E
  dark: canvas=#04141C  panel=#0A2230  raised=#0F2E40  ink=#E6F6FB  ink2=#A9C8D4  ink3=#84A5B3  brandtext=#67E8F9  brandbtn=#22D3EE  btntext=#04141C  inputborder=#4F7387

Violet Dusk
  fonts: Outfit (display) + Plus Jakarta Sans (body)
  brand gradient: #6D28D9 > #A78BFA > #F0ABFC
  light: canvas=#F7F5FD  panel=#FFFFFF  raised=#FFFFFF  ink=#1A1033  ink2=#4A3F6B  ink3=#6A5F8C  brandtext=#6D28D9  brandbtn=#7C3AED  btntext=#FFFFFF  inputborder=#8A7FAE
  dark: canvas=#0B0714  panel=#150E26  raised=#1E1436  ink=#F3EEFF  ink2=#C4B8E6  ink3=#A396CC  brandtext=#C4B5FD  brandbtn=#A78BFA  btntext=#0B0714  inputborder=#6B5E99

Graphite Ice
  fonts: Geist (single family)
  brand gradient: #2563EB > #60A5FA > #E2E8F0
  light: canvas=#F4F5F7  panel=#FFFFFF  raised=#FFFFFF  ink=#0F1115  ink2=#3A3F4A  ink3=#586070  brandtext=#2563EB  brandbtn=#2563EB  btntext=#FFFFFF  inputborder=#7D8594
  dark: canvas=#0B0C0F  panel=#14161B  raised=#1B1E25  ink=#F1F3F7  ink2=#B4BAC6  ink3=#8E95A3  brandtext=#93C5FD  brandbtn=#60A5FA  btntext=#0B0C0F  inputborder=#667082

Clarity Classic
  fonts: Manrope (single family)
  brand gradient: #0F766E > #2DD4BF > #38BDF8
  light: canvas=#F8FAFC  panel=#FFFFFF  raised=#FFFFFF  ink=#0F172A  ink2=#3B465C  ink3=#556078  brandtext=#0F766E  brandbtn=#0F766E  btntext=#FFFFFF  inputborder=#7C879E
  dark: canvas=#0B1220  panel=#121C30  raised=#1A2540  ink=#F1F5F9  ink2=#B5C0D3  ink3=#8F9BB3  brandtext=#5EEAD4  brandbtn=#2DD4BF  btntext=#0B1220  inputborder=#63708F

Verdict text colours (identical in every theme):
  light: allow #166534  warn #92400E  reflect #B91C1C
  dark:  allow #4ADE80  warn #FB923C  reflect #FCA5A5
Decorative verdict fills (orb liquid, glow) are yours to choose within each hue family, never as text. Gold object colour: about #F2C14E with a specular gradient (contrast against the dark WARN orange measured at 1.35:1, so never rely on hue to tell them apart).
Earlier measurement worth knowing: with the older dark WARN #FBBF24 the gold-versus-warn lightness ratio was 1.01:1, and light-mode ALLOW #15803D and WARN #B45309 failed on their tints (4.38 and 4.39); they were replaced by #166534 and #92400E.


----------------------------------------------------------------
APPENDIX B. CODE SKELETONS (starting points written by the prompt author; NOT executed or tested; adapt to the real codebase, then verify)
----------------------------------------------------------------
B1. No-flash theme bootstrap (inline blocking script in the root layout head; also set the same attributes on <html> on the server from cookies; add suppressHydrationWarning on <html> because "system" mode cannot be resolved on the server):

  (function () { try {
    var d = document.documentElement, c = document.cookie;
    var g = function (k) { var m = c.match(new RegExp('(?:^|; )' + k + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : null; };
    var t = g('clar_theme') || localStorage.getItem('clar_theme') || 'indigo-night';
    var m = g('clar_mode')  || localStorage.getItem('clar_mode')  || 'system';
    var f = g('clar_fx')    || localStorage.getItem('clar_fx')    || 'auto';
    if (m === 'system') m = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    if (f === 'auto') {
      var rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      var lite = (navigator.connection && navigator.connection.saveData) ||
                 (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
                 (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
                 (matchMedia('(pointer: coarse)').matches && innerWidth < 768);
      f = rm ? 'off' : (lite ? 'lite' : 'full');
    }
    d.dataset.theme = t; d.dataset.mode = m; d.dataset.fx = f; d.style.colorScheme = m;
  } catch (e) {} })();

B2. Flowing gradient focus border with a registered property (small elements only; static fallback where @property is unsupported):

  @property --angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
  .flow-border {
    border: 1px solid transparent;
    background:
      linear-gradient(var(--surface-panel), var(--surface-panel)) padding-box,
      conic-gradient(from var(--angle), var(--brand-a), var(--brand-b), var(--brand-c), var(--brand-a)) border-box;
  }
  .flow-border:focus-within { animation: flow-spin 6s linear infinite; }
  @keyframes flow-spin { to { --angle: 360deg; } }
  html[data-fx="lite"] .flow-border:focus-within,
  html[data-fx="off"]  .flow-border:focus-within { animation: none; }
  /* the real focus ring still comes from :focus-visible and must keep 3:1 contrast */

B3. Goo filter for SMALL blobs only (nav indicator trail, cursor droplets, orb droplets). Never wrap text in this filter:

  <svg width="0" height="0" aria-hidden="true" focusable="false">
    <filter id="clar-goo-nav" x="-20%" y="-50%" width="140%" height="200%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
      <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="goo" />
      <feComposite in="SourceGraphic" in2="goo" operator="atop" />
    </filter>
  </svg>
  .nav-blobs { filter: url(#clar-goo-nav); }   /* contains only the indicator blob and its trailing droplet */

B4. Liquid circular reveal for theme changes (apply the new attributes synchronously to document.documentElement so the browser snapshot captures the new state; do not wait for a React state update):

  export function switchThemeWithReveal(apply: () => void, x: number, y: number) {
    const fx = document.documentElement.dataset.fx;
    if (!('startViewTransition' in document) || fx !== 'full') { apply(); return; }
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = (document as any).startViewTransition(() => { apply(); });
    t.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 600, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
  }
  ::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }

B5. One scheduler for every JS-driven animation:

  type Cb = (t: number, dt: number) => void;
  const cbs = new Set<Cb>(); let raf = 0, last = 0;
  function loop(t: number) { const dt = t - last; last = t; cbs.forEach(cb => cb(t, dt)); raf = requestAnimationFrame(loop); }
  export function subscribe(cb: Cb) {
    cbs.add(cb);
    if (cbs.size === 1 && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); }
    return () => { cbs.delete(cb); if (!cbs.size) cancelAnimationFrame(raf); };
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else if (cbs.size) { last = performance.now(); raf = requestAnimationFrame(loop); }
  });

B6. Delegated spotlight (glow-follow) writing CSS variables only on the hovered element; coalesce with requestAnimationFrame if profiling shows layout cost:

  document.addEventListener('pointermove', (e) => {
    const el = (e.target as Element).closest('[data-spot]') as HTMLElement | null;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
  [data-spot]::after { content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
    background: radial-gradient(240px circle at var(--mx) var(--my), color-mix(in oklab, var(--brand-fill) 22%, transparent), transparent 60%);
    opacity: 0; transition: opacity 160ms; }
  [data-spot]:hover::after { opacity: 1; }
  html[data-fx="off"] [data-spot]::after { display: none; }

B7. Reduced-motion and tier gate for component code (motion):

  const fx = document.documentElement.dataset.fx; // 'full' | 'lite' | 'off'
  const spring = fx === 'full' ? { type: 'spring', stiffness: 170, damping: 18, mass: 1.1 } : { duration: fx === 'lite' ? 0.15 : 0 };

B8. Hero scene loading shape (client component; the poster is the LCP element and is in the server-rendered markup):

  const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false, loading: () => null });
  // mount only when: fx === 'full' && webglAvailable && !saveData && idle (requestIdleCallback or after the load event);
  // keep <picture> poster visible until the first frame is drawn, then crossfade; on webglcontextlost, show the poster again.

----------------------------------------------------------------
----------------------------------------------------------------
APPENDIX C. SCRIPTS TO RE-RUN (Python 3; save under scripts/frontend-v3/ and run with python -I)
----------------------------------------------------------------

C1. contrast check across all themes (update the dictionaries when tokens change; the script exits nothing special, read the FAIL lists; TOTAL FAILS must be 0):

def lum(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
def cr(a,b):
    la,lb=lum(a),lum(b); hi,lo=max(la,lb),min(la,lb); return (hi+0.05)/(lo+0.05)
def blend(fg,bg,a):
    f=[int(fg.lstrip('#')[i:i+2],16) for i in (0,2,4)]; b=[int(bg.lstrip('#')[i:i+2],16) for i in (0,2,4)]
    return '#%02X%02X%02X'%tuple(round(a*x+(1-a)*y) for x,y in zip(f,b))
V_L=dict(allow='#166534',warn='#92400E',reflect='#B91C1C')
V_D=dict(allow='#4ADE80',warn='#FB923C',reflect='#FCA5A5')
T={
 'Indigo Night':{
  'light':dict(canvas='#F5F7FB',panel='#FFFFFF',raised='#FFFFFF',ink='#0C1226',ink2='#3B4560',ink3='#566080',brandtext='#4F46E5',brandbtn='#4F46E5',btntext='#FFFFFF',inputborder='#7C86A6'),
  'dark':dict(canvas='#060A17',panel='#0E1530',raised='#151D3F',ink='#EEF2FF',ink2='#B6BFDD',ink3='#8F99BD',brandtext='#A5B4FC',brandbtn='#818CF8',btntext='#060A17',inputborder='#5A6590')},
 'Ocean Ink':{
  'light':dict(canvas='#F2F8FA',panel='#FFFFFF',raised='#FFFFFF',ink='#08202B',ink2='#2F4A58',ink3='#4E6877',brandtext='#0E7490',brandbtn='#0E7490',btntext='#FFFFFF',inputborder='#6F8E9E'),
  'dark':dict(canvas='#04141C',panel='#0A2230',raised='#0F2E40',ink='#E6F6FB',ink2='#A9C8D4',ink3='#84A5B3',brandtext='#67E8F9',brandbtn='#22D3EE',btntext='#04141C',inputborder='#4F7387')},
 'Violet Dusk':{
  'light':dict(canvas='#F7F5FD',panel='#FFFFFF',raised='#FFFFFF',ink='#1A1033',ink2='#4A3F6B',ink3='#6A5F8C',brandtext='#6D28D9',brandbtn='#7C3AED',btntext='#FFFFFF',inputborder='#8A7FAE'),
  'dark':dict(canvas='#0B0714',panel='#150E26',raised='#1E1436',ink='#F3EEFF',ink2='#C4B8E6',ink3='#A396CC',brandtext='#C4B5FD',brandbtn='#A78BFA',btntext='#0B0714',inputborder='#6B5E99')},
 'Graphite Ice':{
  'light':dict(canvas='#F4F5F7',panel='#FFFFFF',raised='#FFFFFF',ink='#0F1115',ink2='#3A3F4A',ink3='#586070',brandtext='#2563EB',brandbtn='#2563EB',btntext='#FFFFFF',inputborder='#7D8594'),
  'dark':dict(canvas='#0B0C0F',panel='#14161B',raised='#1B1E25',ink='#F1F3F7',ink2='#B4BAC6',ink3='#8E95A3',brandtext='#93C5FD',brandbtn='#60A5FA',btntext='#0B0C0F',inputborder='#667082')},
 'Clarity Classic':{
  'light':dict(canvas='#F8FAFC',panel='#FFFFFF',raised='#FFFFFF',ink='#0F172A',ink2='#3B465C',ink3='#556078',brandtext='#0F766E',brandbtn='#0F766E',btntext='#FFFFFF',inputborder='#7C879E'),
  'dark':dict(canvas='#0B1220',panel='#121C30',raised='#1A2540',ink='#F1F5F9',ink2='#B5C0D3',ink3='#8F9BB3',brandtext='#5EEAD4',brandbtn='#2DD4BF',btntext='#0B1220',inputborder='#63708F')},
}
fails=0
for th,modes in T.items():
    for mode,c in modes.items():
        V=V_L if mode=='light' else V_D
        checks=[('ink/canvas',c['ink'],c['canvas'],4.5),('ink2/panel',c['ink2'],c['panel'],4.5),('ink3/panel',c['ink3'],c['panel'],4.5),
                ('ink3/raised',c['ink3'],c['raised'],4.5),('brandtext/panel',c['brandtext'],c['panel'],4.5),('brandtext/canvas',c['brandtext'],c['canvas'],4.5),
                ('btntext/brandbtn',c['btntext'],c['brandbtn'],4.5),('brandbtn vs panel (UI 3:1)',c['brandbtn'],c['panel'],3.0),('inputborder/panel',c['inputborder'],c['panel'],3.0)]
        for v,col in V.items():
            for surf in ('panel','raised'):
                checks.append((f'{v}/{surf}',col,c[surf],4.5))
                tint=blend(col,c[surf],0.10 if mode=='light' else 0.16)
                checks.append((f'{v}/{surf}+tint',col,tint,4.5))
        bad=[(n,round(cr(f,b),2),need) for n,f,b,need in checks if cr(f,b)<need]
        mn=min(cr(f,b)/need for n,f,b,need in checks)
        print(f'{th:16} {mode:5} checks={len(checks)} fails={len(bad)}', bad if bad else '')
        fails+=len(bad)
print('TOTAL FAILS',fails)

C2. font check (needs: pip install fonttools brotli). Run it on the built font files, for example the .woff2 files under frontend/.next/static/media after a production build:

from fontTools.ttLib import TTFont
import sys
for p in sys.argv[1:]:
    f = TTFont(p)
    cmap = f.getBestCmap()
    feats = set(r.FeatureTag for r in f['GSUB'].table.FeatureList.FeatureRecord) if 'GSUB' in f else set()
    print(p, '| rupee U+20B9:', 0x20B9 in cmap, '| tnum:', 'tnum' in feats)


APPENDIX D. HUMAN SIGN-OFF PACKAGE (you produce the materials; the owner and real people judge)
----------------------------------------------------------------
Produce under docs/frontend-v3/:
  - before/ and after/ screenshot sheets: every route x 320, 768, 1280 px x light/dark in the default theme, plus a 10-combination theme gallery of /design-system, /check with the canonical result, and the landing hero.
  - Short Playwright screen recordings (webm) of each signature moment in tier Full and in tier Lite, and of the theme dial reveal.
  - REPORT.md, ROUTES.md and the contrast, font and axe outputs.
  - A one-page owner checklist listing the items below with the exact URL or command to start each.
Owner checks (not yours to claim as done):
  1. Aesthetic judgement per theme and per mode: which theme is the default; whether Clarity Classic stays; whether the liquid effects feel distinctive without hurting reading.
  2. Real devices: iOS Safari and Android Chrome (animation smoothness, theme switch, bottom nav safe areas, keyboard overlays on the amount input, tier auto-selection).
  3. One real Google sign-in after the Google Cloud Console origins and consent screen are set.
  4. Five-second test on the landing page with at least 5 people (what is this, what would you do first) and three task runs: first verdict, create a goal, export history; record time and errors; optionally the 10-question SUS.
  5. Decisions in section 13, and whether to pay the Antideploy unlock before shipping.

=== END OF AGENT PROMPT ===
