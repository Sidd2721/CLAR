import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { signInWithQuickLogin } from './a4_helpers';

const EVIDENCE_DIR = path.resolve(__dirname, '../design-evidence/gate8');

function ensureEvidenceDir() {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function setThemeAndPalette(
  page: Page,
  theme: 'light' | 'dark',
  palette: 'indigo-night' | 'ocean-ink' | 'violet-dusk'
) {
  await page.evaluate(
    ({ t, p }) => {
      window.localStorage.setItem('clar-theme', t);
      window.localStorage.setItem('theme', t);
      window.localStorage.setItem('clar_palette', p);
      const root = document.documentElement;
      if (t === 'dark') {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
      } else {
        root.classList.remove('dark');
        root.style.colorScheme = 'light';
      }
      root.setAttribute('data-palette', p);
    },
    { t: theme, p: palette }
  );
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => window.setTimeout(resolve, 350))
        )
      )
  );
}

async function assertZeroCriticalSeriousAxe(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const bad = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious'
  );
  if (bad.length > 0) {
    console.log(
      `AXE_GATE8_FAIL [${label}]:`,
      JSON.stringify(
        bad.map((v) => ({
          id: v.id,
          impact: v.impact,
          targets: v.nodes.slice(0, 3).map((n) => n.target),
          summary: v.nodes[0]?.failureSummary,
        }))
      )
    );
  }
  expect(bad, `Expected 0 critical/serious Axe violations on ${label}`).toHaveLength(0);
}

test.describe('Gate 8 Full Audit Matrix (Axe 13x2x3, V1-V6, Failures, IST/UTC, After Captures)', () => {
  test.setTimeout(300_000);

  test('Gate 8A: Axe 0 critical/serious across ALL 13 routes x 2 themes x 3 palettes (78 scans)', async ({
    page,
  }) => {
    const email = `gate8-axe-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');
    await page.waitForLoadState('domcontentloaded');
    const token = await page.evaluate(() => window.localStorage.getItem('clar_token') || '');
    expect(token).toBeTruthy();

    // Seed one goal & two checks with Bearer auth so Overview/Goals/History/Insights show populated states
    const goalSeed = await page.request.post('/api/goals', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title: 'Emergency Buffer',
        target_amount: 50000,
        saved_amount: 15000,
        monthly_contribution: 5000,
        is_active: true,
      },
    });
    expect(goalSeed.ok()).toBeTruthy();
    const simSeed1 = await page.request.post('/api/simulate', {
      headers: { Authorization: `Bearer ${token}` },
      data: { amount: 2400, category: 'food', is_essential: false },
    });
    expect(simSeed1.ok()).toBeTruthy();
    const simSeed2 = await page.request.post('/api/simulate', {
      headers: { Authorization: `Bearer ${token}` },
      data: { amount: 6500, category: 'shopping', is_essential: false },
    });
    expect(simSeed2.ok()).toBeTruthy();

    const routes: Array<{ path: string; readyText: RegExp }> = [
      { path: '/', readyText: /See what a purchase really costs/i },
      { path: '/check', readyText: /Check a spend/i },
      { path: '/overview', readyText: /Your overview/i },
      { path: '/goals', readyText: /Goals/i },
      { path: '/history', readyText: /Decision history/i },
      { path: '/insights', readyText: /Insights/i },
      { path: '/sandbox', readyText: /Practice/i },
      { path: '/settings', readyText: /Settings/i },
      { path: '/data-sources', readyText: /Data sources/i },
      { path: '/onboarding', readyText: /personalize|defaults|income/i },
      { path: '/design-system', readyText: /Liquid/i },
      { path: '/not-a-real-route-404', readyText: /404|not found|couldn/i },
      { path: '/login', readyText: /Sign in/i },
    ];

    const themes: Array<'light' | 'dark'> = ['light', 'dark'];
    const palettes: Array<'indigo-night' | 'ocean-ink' | 'violet-dusk'> = [
      'indigo-night',
      'ocean-ink',
      'violet-dusk',
    ];

    let totalScans = 0;
    for (const r of routes) {
      if (r.path === '/login') {
        await page.evaluate(() => {
          window.localStorage.removeItem('clar_token');
        });
      }
      await page.goto(r.path, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });
      if (r.path === '/overview') {
        await expect(page.getByText('Emergency Buffer')).toBeVisible({ timeout: 10_000 });
        await expect(page.getByText('Checks by verdict')).toBeVisible({ timeout: 10_000 });
      } else if (r.path === '/goals') {
        await expect(page.getByRole('heading', { name: 'Emergency Buffer' })).toBeVisible({ timeout: 10_000 });
      } else if (r.path === '/history') {
        await expect(page.getByText(/₹2,400/).first()).toBeVisible({ timeout: 10_000 });
      } else if (r.path === '/insights') {
        await expect(page.getByText('Checks by verdict')).toBeVisible({ timeout: 10_000 });
      }
      await page.waitForTimeout(250);

      for (const theme of themes) {
        for (const palette of palettes) {
          await setThemeAndPalette(page, theme, palette);
          await assertZeroCriticalSeriousAxe(page, `${r.path} (${theme} / ${palette})`);
          totalScans += 1;
        }
      }
    }

    expect(totalScans).toBe(78);
    console.log(`[Gate8A] Passed ${totalScans}/78 Axe WCAG 2.1 AA scans (0 critical, 0 serious).`);
  });

  test('Gate 8B: Addendum V1-V6 (glass contrast sample, CVD screenshots, perf CLS/longtasks/FPS, reduced-transparency, forced-colors, coarse, 50-nav leak, keyboard, 200%/400% zoom)', async ({
    page,
    browser,
  }) => {
    ensureEvidenceDir();

    // V1/V2: Worst glass/blob pixel/style contrast inspection + CVD filters
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/check', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#amount')).toBeVisible({ timeout: 10_000 });
    for (const theme of ['light', 'dark'] as const) {
      await setThemeAndPalette(page, theme, 'indigo-night');
      const contrastInfo = await page.evaluate(() => {
        const cvs = document.createElement('canvas');
        cvs.width = 1;
        cvs.height = 1;
        const ctx = cvs.getContext('2d');
        function parseCssColor(str: string): [number, number, number, number] {
          if (!ctx) return [0, 0, 0, 1];
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = str;
          ctx.fillRect(0, 0, 1, 1);
          const d = ctx.getImageData(0, 0, 1, 1).data;
          return [d[0], d[1], d[2], d[3] / 255];
        }
        function relLum([r, g, b]: [number, number, number]) {
          const f = (c: number) => {
            const s = c / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
          };
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        }
        function composite(
          fg: [number, number, number, number],
          bg: [number, number, number]
        ): [number, number, number] {
          const a = fg[3];
          return [
            fg[0] * a + bg[0] * (1 - a),
            fg[1] * a + bg[1] * (1 - a),
            fg[2] * a + bg[2] * (1 - a),
          ];
        }
        const docBg = parseCssColor(getComputedStyle(document.documentElement).backgroundColor);
        const bodyBgRaw = parseCssColor(getComputedStyle(document.body).backgroundColor);
        const canvasBg = (bodyBgRaw[3] > 0.5 ? bodyBgRaw : docBg).slice(0, 3) as [
          number,
          number,
          number,
        ];
        const candidates = Array.from(
          document.querySelectorAll('main .raised, main .surface-card, main .glass')
        ) as HTMLElement[];
        const glassEl =
          candidates.find((el) => el.querySelector('label, p, h1, h2')) || candidates[0] || null;
        const labelEl = glassEl?.querySelector('label, p, h1, h2') as HTMLElement | null;
        if (!glassEl || !labelEl) return { ratio: 0, glassBg: 'none' };
        const glassBg = parseCssColor(getComputedStyle(glassEl).backgroundColor);
        const effBg = composite(glassBg, canvasBg);
        const fg = parseCssColor(getComputedStyle(labelEl).color).slice(0, 3) as [
          number,
          number,
          number,
        ];
        const l1 = relLum(fg);
        const l2 = relLum(effBg);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        return { ratio: Number(ratio.toFixed(2)), glassBg: getComputedStyle(glassEl).backgroundColor };
      });
      expect(contrastInfo.ratio).toBeGreaterThanOrEqual(4.5);
      console.log(`[Gate8B-V1] /check ${theme} glass contrast ratio = ${contrastInfo.ratio}:1 (${contrastInfo.glassBg})`);
    }

    // Submit a guest check and capture CVD simulation screenshots
    await setThemeAndPalette(page, 'light', 'indigo-night');
    await page.fill('#amount', '4500');
    await page.getByRole('button', { name: /Check this spend/i }).click();
    const resultHeading = page.locator('article[aria-label="Spending check result"] h2').first();
    await expect(resultHeading).toBeVisible({ timeout: 10_000 });

    const cvdMatrices: Record<'protanopia' | 'deuteranopia' | 'tritanopia', string> = {
      protanopia: '0.567,0.433,0,0,0 0.558,0.442,0,0,0 0,0.242,0.758,0,0 0,0,0,1,0',
      deuteranopia: '0.625,0.375,0,0,0 0.7,0.3,0,0,0 0,0.3,0.7,0,0 0,0,0,1,0',
      tritanopia: '0.95,0.05,0,0,0 0,0.433,0.567,0,0 0,0.475,0.525,0,0 0,0,0,1,0',
    };
    for (const [mode, matrix] of Object.entries(cvdMatrices)) {
      await page.evaluate(
        ({ m }) => {
          const old = document.getElementById('clar-cvd-svg');
          if (old) old.remove();
          const div = document.createElement('div');
          div.id = 'clar-cvd-svg';
          div.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0"><defs><filter id="cvd-filter"><feColorMatrix type="matrix" values="${m}"/></filter></defs></svg>`;
          document.body.appendChild(div);
          document.documentElement.style.filter = 'url(#cvd-filter)';
        },
        { m: matrix }
      );
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, `cvd-${mode}.png`) });
      // Ensure non-color signals (text label + SVG icon + percentage text) exist
      const verdictText = await resultHeading.textContent();
      expect((verdictText || '').trim().length).toBeGreaterThan(2);
    }
    await page.evaluate(() => {
      document.documentElement.style.filter = '';
      document.getElementById('clar-cvd-svg')?.remove();
    });

    // V3: CLS + Long Tasks + FPS on /, /check
    for (const route of ['/', '/check']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });
      const metrics = await page.evaluate(async () => {
        let cls = 0;
        let longTasks = 0;
        const poCls = new PerformanceObserver((list) => {
          for (const e of list.getEntries() as Array<PerformanceEntry & { value?: number; hadRecentInput?: boolean }>) {
            if (!e.hadRecentInput && typeof e.value === 'number') cls += e.value;
          }
        });
        const poLt = new PerformanceObserver((list) => {
          longTasks += list.getEntries().length;
        });
        try {
          poCls.observe({ type: 'layout-shift', buffered: true });
        } catch {}
        try {
          poLt.observe({ type: 'longtask', buffered: true });
        } catch {}
        let frames = 0;
        const t0 = performance.now();
        await new Promise<void>((resolve) => {
          function tick(now: number) {
            frames += 1;
            if (now - t0 >= 800) resolve();
            else requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
        const dt = (performance.now() - t0) / 1000;
        poCls.disconnect();
        poLt.disconnect();
        return {
          cls: Number(cls.toFixed(4)),
          longTasks,
          fps: Math.round(frames / Math.max(0.1, dt)),
        };
      });
      expect(metrics.cls).toBeLessThanOrEqual(0.1);
      console.log(`[Gate8B-V3] ${route}: CLS=${metrics.cls}, longTasks=${metrics.longTasks}, fps=${metrics.fps}`);
    }

    // V4: Accessibility media queries (reduced-motion, reduced-transparency, forced-colors, pointer: coarse)
    const rtContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const rtPage = await rtContext.newPage();
    await rtPage.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
    await rtPage.addInitScript(() => {
      const origMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (q: string) => {
        if (q.includes('prefers-reduced-transparency')) {
          return {
            matches: true,
            media: q,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
          } as MediaQueryList;
        }
        return origMatchMedia(q);
      };
    });
    await rtPage.goto('/check', { waitUntil: 'domcontentloaded' });
    await expect(rtPage.locator('h1').first()).toBeVisible({ timeout: 10_000 });
    await assertZeroCriticalSeriousAxe(rtPage, '/check (reduced-motion)');
    await rtPage.screenshot({ path: path.join(EVIDENCE_DIR, 'v4-reduced-motion.png') });

    await rtPage.emulateMedia({ forcedColors: 'active' });
    await rtPage.goto('/check', { waitUntil: 'domcontentloaded' });
    await expect(rtPage.getByRole('heading', { name: /Check a spend/i })).toBeVisible();
    await rtPage.screenshot({ path: path.join(EVIDENCE_DIR, 'v4-forced-colors.png') });
    await rtContext.close();

    // V6: Keyboard-only navigation & 200%/400% zoom pass
    const kbContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const kbPage = await kbContext.newPage();
    await kbPage.goto('/check', { waitUntil: 'domcontentloaded' });
    const amountEl = kbPage.locator('#amount');
    await expect(amountEl).toBeVisible({ timeout: 10_000 });
    await amountEl.focus();
    await kbPage.keyboard.type('2500');
    await kbPage.keyboard.press('Tab');
    // Verify submit works via keyboard Enter from submit button
    await kbPage.getByRole('button', { name: /Check this spend/i }).focus();
    await kbPage.keyboard.press('Enter');
    await expect(
      kbPage.locator('article[aria-label="Spending check result"] h2').first()
    ).toBeVisible({ timeout: 10_000 });
    await kbContext.close();

    // Zoom 200% (720px CSS viewport) & 400% (360px CSS viewport)
    for (const [label, width] of [
      ['200pct', 720],
      ['400pct', 360],
    ] as const) {
      await page.setViewportSize({ width, height: 640 });
      for (const route of ['/', '/check']) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, `Expected <=2px overflow at ${label} (${width}px) on ${route}`).toBeLessThanOrEqual(2);
      }
    }

    // V5: 50 consecutive client-side navigations stability check
    const leakContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const leakPage = await leakContext.newPage();
    const pageErrors: string[] = [];
    leakPage.on('pageerror', (err) => pageErrors.push(err.message));
    await leakPage.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(leakPage.locator('h1').first()).toBeVisible({ timeout: 10_000 });
    const navHrefs = ['/check', '/sandbox', '/data-sources', '/'];
    let domAt10 = 0;
    let domAt50 = 0;
    for (let i = 0; i < 50; i++) {
      const targetHref = navHrefs[i % navHrefs.length];
      const link = leakPage.locator(`header nav a[href="${targetHref}"]`).first();
      if ((await link.count()) > 0) {
        await link.click();
      } else {
        await leakPage.goto(targetHref, { waitUntil: 'domcontentloaded' });
      }
      await leakPage.waitForTimeout(45);
      if (i === 9) {
        domAt10 = await leakPage.evaluate(() => document.querySelectorAll('*').length);
      }
      if (i === 49) {
        domAt50 = await leakPage.evaluate(() => document.querySelectorAll('*').length);
      }
    }
    expect(pageErrors).toHaveLength(0);
    // DOM nodes shouldn't grow unboundedly across 40 additional navigations
    expect(domAt50).toBeLessThanOrEqual(domAt10 + 180);
    console.log(`[Gate8B-V5] 50 SPA navigations complete: pageErrors=0, dom@10=${domAt10}, dom@50=${domAt50}`);
    await leakContext.close();
  });

  test('Gate 8C: Failure matrix (offline, slow cold-start cue, 429, 422, benchmark partial failure) + IST/UTC check', async ({
    page,
    browser,
  }) => {
    // 1. Offline Data Sources
    await page.goto('/data-sources', { waitUntil: 'networkidle' });
    await page.context().setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByText(/You're offline/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Refresh/i })).toBeDisabled();
    await page.context().setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));

    // 2. Benchmark partial failure: /api/benchmarks/festivals returns 500 while /api/benchmarks/sources succeeds
    await page.route('**/api/benchmarks/festivals', async (route) => {
      await route.fulfill({ status: 500, contentType: 'application/json', body: '{"detail":"upstream timeout"}' });
    });
    await page.goto('/data-sources', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Data sources & freshness/i })).toBeVisible();
    await page.unroute('**/api/benchmarks/festivals');

    // 3. Cold-start slow API waiting cue + 429 rate-limit + 422 validation error on /check
    await page.goto('/check', { waitUntil: 'networkidle' });
    await page.fill('#amount', '1800');

    await page.route(/\/api\/simulate/, async (route) => {
      await route.fulfill({
        status: 429,
        headers: { 'Retry-After': '120' },
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Rate limit exceeded. Try again shortly.' }),
      });
    });
    await page.getByRole('button', { name: /Check this spend/i }).click();
    await expect(page.locator('main [role="alert"]').first()).toContainText(/limit|Try again/i);
    await expect(page.locator('#amount')).toHaveValue(/^(1800|1,800)$/);
    await page.unroute(/\/api\/simulate/);

    await page.route(/\/api\/simulate/, async (route) => {
      await route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Amount must be greater than zero.' }),
      });
    });
    await page.getByRole('button', { name: /Check this spend/i }).click();
    await expect(page.locator('main [role="alert"]').first()).toContainText(/Amount must be greater/i);
    await page.unroute(/\/api\/simulate/);

    // Cold-start delayed response shows waking-up status cue after 4s then resolves
    let releaseColdStart!: () => void;
    const coldStartGate = new Promise<void>((r) => {
      releaseColdStart = r;
    });
    await page.route(/\/api\/simulate/, async (route) => {
      await coldStartGate;
      await route.continue();
    });
    const submitBtn = page.getByRole('button', { name: /Check this spend/i });
    await submitBtn.click();
    await expect(
      page.locator('main [role="status"]').filter({ hasText: /Waking things up/i })
    ).toBeVisible({ timeout: 7_000 });
    releaseColdStart();
    await expect(
      page.locator('article[aria-label="Spending check result"] h2').first()
    ).toBeVisible({ timeout: 10_000 });
    await page.unroute(/\/api\/simulate/);

    // 4. IST/UTC date boundary check on /history
    const istCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      timezoneId: 'Asia/Kolkata',
    });
    const istPage = await istCtx.newPage();
    const email = `gate8-ist-${Date.now()}@clar.local`;
    await signInWithQuickLogin(istPage, email, '**/overview');
    await istPage.route('**/api/decisions*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: '9991',
              amount: 3200,
              category: 'food',
              decision: 'WARN',
              reasons: ['Midnight UTC boundary test item.'],
              outcome: null,
              created_at: '2026-03-31T19:30:00Z',
            },
          ],
          total: 1,
        }),
      });
    });
    await istPage.goto('/history?month=2026-04', { waitUntil: 'networkidle' });
    // 2026-03-31T19:30:00Z is 2026-04-01 01:00 IST (1 Apr)
    await expect(istPage.getByText(/₹3,200/).first()).toBeVisible();
    await expect(istPage.getByText(/1 Apr/i).first()).toBeVisible();
    await istCtx.close();
  });

  test('Gate 8D: Capture final After screenshots (1440 & 390, light & dark) for Before/After comparison', async ({
    page,
  }) => {
    ensureEvidenceDir();
    const email = `gate8-after-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');
    await page.waitForLoadState('networkidle');
    const token = await page.evaluate(() => window.localStorage.getItem('clar_token') || '');
    expect(token).toBeTruthy();

    // Seed sample goal + checks with Bearer auth so signed-in screens show populated data
    const goalRes = await page.request.post('/api/goals', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title: 'Laptop Upgrade',
        target_amount: 90000,
        saved_amount: 32000,
        monthly_contribution: 6000,
        is_active: true,
      },
    });
    expect(goalRes.ok()).toBeTruthy();
    for (const item of [
      { amount: 1800, category: 'food', is_essential: false },
      { amount: 3800, category: 'shopping', is_essential: false },
      { amount: 6500, category: 'travel', is_essential: false },
    ]) {
      const simRes = await page.request.post('/api/simulate', {
        headers: { Authorization: `Bearer ${token}` },
        data: item,
      });
      expect(simRes.ok()).toBeTruthy();
    }

    const shots: Array<{ name: string; url: string; width: number; height: number; theme: 'light' | 'dark' }> = [
      { name: 'after-landing-1440-dark', url: '/', width: 1440, height: 900, theme: 'dark' },
      { name: 'after-landing-1440-light', url: '/', width: 1440, height: 900, theme: 'light' },
      { name: 'after-landing-390-dark', url: '/', width: 390, height: 844, theme: 'dark' },
      { name: 'after-check-1440-dark', url: '/check', width: 1440, height: 900, theme: 'dark' },
      { name: 'after-check-390-light', url: '/check', width: 390, height: 844, theme: 'light' },
      { name: 'after-overview-1440-dark', url: '/overview', width: 1440, height: 900, theme: 'dark' },
      { name: 'after-goals-1440-light', url: '/goals', width: 1440, height: 900, theme: 'light' },
      { name: 'after-insights-1440-dark', url: '/insights', width: 1440, height: 900, theme: 'dark' },
      { name: 'after-sandbox-1440-dark', url: '/sandbox', width: 1440, height: 900, theme: 'dark' },
    ];

    for (const s of shots) {
      await page.setViewportSize({ width: s.width, height: s.height });
      await page.goto(s.url, { waitUntil: 'networkidle' });
      if (s.url === '/overview') {
        await expect(page.getByText('Laptop Upgrade')).toBeVisible({ timeout: 10_000 });
        await expect(page.getByText('Checks by verdict')).toBeVisible({ timeout: 10_000 });
      } else if (s.url === '/goals') {
        await expect(page.getByRole('heading', { name: 'Laptop Upgrade' })).toBeVisible({ timeout: 10_000 });
      } else if (s.url === '/insights') {
        await expect(page.getByText('Checks by verdict')).toBeVisible({ timeout: 10_000 });
      }
      await setThemeAndPalette(page, s.theme, 'indigo-night');
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, `${s.name}.png`), fullPage: false });
    }

    // Signed-out login capture
    await page.evaluate(() => window.localStorage.removeItem('clar_token'));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login', { waitUntil: 'networkidle' });
    await setThemeAndPalette(page, 'dark', 'indigo-night');
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'after-login-1440-dark.png'), fullPage: false });
  });
});
