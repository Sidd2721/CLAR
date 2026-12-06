import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parseIndianAmount } from '../lib/amount-parser';
import { formatPct } from '../lib/format';
import { VERDICT_LABELS, signInWithQuickLogin } from './a4_helpers';

async function checkNoOverflow(page: Page, width: number, label: string) {
  await page.setViewportSize({ width, height: 860 });
  await page.waitForTimeout(120);
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow on ${label} at ${width}px (scrollWidth=${metrics.scrollWidth}, clientWidth=${metrics.clientWidth})`
  ).toBeLessThanOrEqual(metrics.clientWidth + 1);
}

test.describe('V2 Unit & Acceptance Gates', () => {
  test('parseIndianAmount handles 25+ valid and invalid Indian shorthand cases', () => {
    const validCases: Array<[string, number, boolean]> = [
      ['1', 1, false],
      ['500', 500, false],
      ['6,500', 6500, false],
      ['₹1,25,000', 125000, false],
      ['6k', 6000, true],
      ['6K', 6000, true],
      ['1.5k', 1500, true],
      ['12 thousand', 12000, true],
      ['1l', 100000, true],
      ['1.5l', 150000, true],
      ['1.5 lakh', 150000, true],
      ['2.25 lacs', 225000, true],
      ['10 lakhs', 1000000, true],
      ['1cr', 10000000, true],
      ['1 crore', 10000000, true],
      ['0.5cr', 5000000, true],
    ];

    for (const [input, expected, expectedShort] of validCases) {
      const res = parseIndianAmount(input);
      expect(res.ok, `Expected valid parse for "${input}", got ${res.error}`).toBe(true);
      expect(res.value).toBe(expected);
      expect(res.usedShorthand).toBe(expectedShort);
    }

    const invalidCases = [
      '',
      '   ',
      '0',
      '-500',
      '100.5',
      'abc',
      '6k extra',
      '1.2345k',
      '10000001',
      '2cr',
      '1.5 crores',
      '₹0',
    ];

    for (const input of invalidCases) {
      const res = parseIndianAmount(input);
      expect(res.ok, `Expected invalid parse for "${input}"`).toBe(false);
      expect(res.value).toBeNull();
      expect(res.error).toBeTruthy();
    }
  });

  test('Gate 1: /auth-config has no-store header and /login handles Google unconfigured & blocked script', async ({
    page,
    browser,
  }) => {
    const cfgRes = await page.request.get('/auth-config');
    expect(cfgRes.status()).toBe(200);
    expect(cfgRes.headers()['cache-control']).toContain('no-store');
    const cfgJson = await cfgRes.json();
    expect('googleClientId' in cfgJson).toBe(true);

    // Unconfigured Google client ID shows honest fallback without crashing
    await page.route('**/auth-config', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ googleClientId: '' }),
      })
    );
    await page.goto('/login');
    await expect(
      page.getByText(/Google sign-in isn't available right now/i)
    ).toBeVisible();
    await page.unroute('**/auth-config');

    // Blocked third-party Google script resolves cleanly via timeout/error fallback
    const blockedCtx = await browser.newContext();
    const blockedPage = await blockedCtx.newPage();
    await blockedPage.route('**/auth-config', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ googleClientId: '1234567890-test.apps.googleusercontent.com' }),
      })
    );
    await blockedPage.route(/accounts\.google\.com|gstatic\.com\/gsi/, (route) =>
      route.fulfill({ status: 403, contentType: 'text/plain', body: 'blocked' })
    );
    await blockedPage.goto('/login');
    await expect(
      blockedPage.getByText(/Google sign-in isn't available right now/i).first()
    ).toBeVisible({ timeout: 7000 });
    // Email submit remains visible and primary
    await expect(blockedPage.getByRole('button', { name: /Sign in with email/i })).toBeVisible();
    await blockedCtx.close();
  });

  test('Atmosphere per route, WebGL-off fallback poster, and reduced motion', async ({ page }) => {
    // Force WebGL disabled before page scripts run
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
          return null;
        }
        return orig.apply(this, [type, ...args] as never);
      };
    });

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-atmosphere', 'night');
    await expect(page.getByRole('img', { name: /Time slabs illustration/i })).toBeVisible();

    await page.goto('/check');
    await expect(page.locator('html')).toHaveAttribute('data-atmosphere', 'focus');

    // Submit a guest check and verify verdict atmosphere attribute on html
    await page.fill('#amount', '6k');
    await expect(page.getByText(/= ₹6,000/)).toBeVisible();
    await page.getByRole('button', { name: /Check this spend/i }).click();
    await expect(
      page
        .getByText(
          new RegExp(`^(${VERDICT_LABELS.ALLOW}|${VERDICT_LABELS.WARN}|${VERDICT_LABELS.REFLECT})$`)
        )
        .first()
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-verdict', /^(allow|warn|reflect)$/);

    // Compare alternatives disclosure opens
    await page.getByRole('button', { name: /Compare options/i }).click();
    await expect(page.getByText(/25% lower|50% lower|If essential/i).first()).toBeVisible();

    await page.goto('/sandbox');
    await expect(page.locator('html')).toHaveAttribute('data-atmosphere', 'blueprint');

    expect(errors, `Unexpected runtime page errors: ${errors.join('; ')}`).toEqual([]);
  });

  test('Failure matrix: /check API 500 preserves amount and shows retry state', async ({ page }) => {
    await page.route('**/api/simulate/guest', (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Engine temporarily busy' }),
      })
    );

    await page.goto('/check');
    await page.fill('#amount', '4.5k');
    await page.getByRole('button', { name: /Check this spend/i }).click();
    await expect(page.getByRole('button', { name: /Try again/i })).toBeVisible();
    await expect(page.locator('#amount')).toHaveValue('4,500');
  });

  test('3 palettes x 2 modes: axe 0 critical/serious + 0 overflow at 390/768/1440', async ({
    page,
  }) => {
    await signInWithQuickLogin(page, `v2-palette-${Date.now()}@clar.local`);

    const palettes = ['indigo-night', 'ocean-ink', 'violet-dusk'] as const;
    for (const p of palettes) {
      await page.goto('/settings');
      await page.evaluate((pal) => {
        localStorage.setItem('clar_palette', pal);
        document.documentElement.dataset.palette = pal;
      }, p);

      for (const mode of ['light', 'dark'] as const) {
        await page.evaluate((m) => {
          localStorage.setItem('theme', m);
          document.documentElement.classList.toggle('dark', m === 'dark');
        }, mode);

        await page.goto('/overview');
        await expect(page.getByRole('heading', { name: /Your overview/i })).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-palette', p);
        await page.waitForTimeout(300);

        const axe = await new AxeBuilder({ page }).analyze();
        const seriousOrCrit = axe.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious'
        );
        expect(
          seriousOrCrit,
          `Axe violations for palette=${p} mode=${mode}: ${JSON.stringify(seriousOrCrit.map((v) => v.id))}`
        ).toHaveLength(0);

        if (p === 'indigo-night' && mode === 'dark') {
          await checkNoOverflow(page, 390, '/overview (dark)');
          await checkNoOverflow(page, 768, '/overview (dark)');
          await checkNoOverflow(page, 1440, '/overview (dark)');
        }
      }
    }

    // Mobile & tablet overflow across public + core app pages
    for (const route of ['/', '/login', '/check', '/goals', '/history', '/insights', '/sandbox', '/settings', '/data-sources']) {
      await page.goto(route);
      await checkNoOverflow(page, 390, route);
      await checkNoOverflow(page, 1440, route);
    }
  });

  test('Gate 1 P0-1: formatPct handles all boundaries and /check shows 3.3% for 500/15000', async ({
    page,
  }) => {
    expect(formatPct(0)).toBe('0%');
    expect(formatPct(-5)).toBe('0%');
    expect(formatPct(Number.NaN)).toBe('0%');
    expect(formatPct(Number.POSITIVE_INFINITY)).toBe('0%');
    expect(formatPct(0.049)).toBe('<0.1%');
    expect(formatPct(0.05)).toBe('<0.1%');
    expect(formatPct((1 / 15000) * 100)).toBe('<0.1%');
    expect(formatPct(0.1)).toBe('0.1%');
    expect(formatPct((500 / 15000) * 100)).toBe('3.3%');
    expect(formatPct(9.95)).toBe('9.9%');
    expect(formatPct(9.99)).toBe('9.9%');
    expect(formatPct(10)).toBe('10%');
    expect(formatPct(19)).toBe('19%');
    expect(formatPct(100)).toBe('100%');
    expect(formatPct(125)).toBe('125%');

    await page.goto('/check');
    await page.fill('#amount', '500');
    await page.getByRole('button', { name: /Check this spend/i }).click();
    await expect(page.getByText(/3\.3% of flexible budget/i)).toBeVisible();
  });

  test('Gate 1 P1-1..P1-3: mobile banner/nav at 360/390/412, guest nav order & signed-out previews', async ({
    page,
  }) => {
    for (const width of [360, 390, 412]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/check');
      const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
      await expect(mobileNav).toBeVisible();
      const checkLink = mobileNav.getByRole('link', { name: /Check a spend/i });
      await expect(checkLink).toContainText('Check');
      await checkNoOverflow(page, width, `/check guest (${width})`);
    }

    // Signed-out guest desktop nav has Check & Practice first, locked tabs marked "needs sign-in"
    await page.setViewportSize({ width: 1280, height: 840 });
    await page.goto('/check');
    const desktopNav = page.getByRole('navigation', { name: 'Main navigation' });
    const navTexts = await desktopNav.locator('a').allInnerTexts();
    expect(navTexts.slice(0, 2).map((s) => s.trim())).toEqual(['Check', 'Practice']);
    await expect(desktopNav.getByRole('link', { name: 'Overview, needs sign-in' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Goals, needs sign-in' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Insights, needs sign-in' })).toBeVisible();

    // Signed-out previews on Overview, Goals, Insights
    for (const [route, cta] of [
      ['/overview', /Sign in to see your data/i],
      ['/goals', /Sign in to track your goals/i],
      ['/insights', /Sign in to view your insights/i],
    ] as const) {
      await page.goto(route);
      await expect(page.getByText(/Sample data\. Yours appears after you sign in\./i)).toBeVisible();
      await expect(page.getByRole('link', { name: cta })).toBeVisible();
    }
  });

  test('Gate 3: Liquid primitives L1/L3/L6 states matrix, reduced motion, WebKit goo fallback & FPS', async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/design-system');

    // L1 Vessels visible with accessible labels
    await expect(page.getByRole('img', { name: /Budget drain: 68% \(projected 50%\)/i })).toBeVisible();
    await expect(page.getByRole('img', { name: /Goal boost: 54% \(projected 78%\)/i })).toBeVisible();
    await expect(page.getByRole('img', { name: /Looks fine: 82%/i })).toBeVisible();
    await expect(page.getByRole('img', { name: /Think twice: 48%/i })).toBeVisible();
    await expect(page.getByRole('img', { name: /Pause: 24%/i })).toBeVisible();

    // L3 LiquidButton pointer-entry updates --lx / --ly
    const liquidBtn = page.getByRole('button', { name: 'Liquid primary' });
    await liquidBtn.scrollIntoViewIfNeeded();
    await expect(liquidBtn).toBeVisible();
    await liquidBtn.hover({ position: { x: 18, y: 20 } });
    const lx = await liquidBtn.evaluate((el) => el.style.getPropertyValue('--lx'));
    expect(lx).toMatch(/^\d+%$/);

    // Capture Gate 3 specimen screenshots (Chromium light/dark + WebKit)
    const gate3Dir = path.resolve(__dirname, '..', 'design-evidence', 'gate3');
    fs.mkdirSync(gate3Dir, { recursive: true });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(100);
    if (browserName === 'webkit') {
      await page.screenshot({ path: path.join(gate3Dir, 'design-system-gate3-webkit.png'), fullPage: true });
    } else {
      await page.screenshot({ path: path.join(gate3Dir, 'design-system-gate3-light.png'), fullPage: true });
      await page.evaluate(() => {
        localStorage.setItem('theme', 'dark');
        document.documentElement.classList.add('dark');
      });
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(gate3Dir, 'design-system-gate3-dark.png'), fullPage: true });
      await page.evaluate(() => {
        localStorage.setItem('theme', 'light');
        document.documentElement.classList.remove('dark');
      });
    }

    // L6 Switch, Slider, ProgressBar, and Goo mode (plain-pill on WebKit, svg-goo on Chromium)
    const switchEl = page.getByRole('switch', { name: /Design system switch specimen/i });
    await expect(switchEl).toHaveAttribute('aria-checked', 'true');
    const gooEl = page.locator('[data-goo-mode]');
    await expect(gooEl).toHaveAttribute(
      'data-goo-mode',
      browserName === 'webkit' ? 'plain-pill' : 'svg-goo'
    );

    const sliderEl = page.getByRole('slider', { name: /Liquid slider specimen/i });
    await sliderEl.focus();
    await sliderEl.press('ArrowRight');
    await expect(page.getByRole('img', { name: /Budget drain: 63%/i })).toBeVisible();

    // Measure rAF frame pacing for ~700ms (Windows headless WebKit throttles rAF to 1Hz)
    const fps = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let frames = 0;
          const start = performance.now();
          function tick(now: number) {
            frames += 1;
            if (now - start >= 700) {
              resolve(Math.round((frames * 1000) / (now - start)));
              return;
            }
            requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        })
    );
    console.log(`[Gate3-FPS] browser=${browserName} fps=${fps}`);
    if (browserName !== 'webkit') {
      expect(fps).toBeGreaterThanOrEqual(20);
    } else {
      expect(fps).toBeGreaterThanOrEqual(1);
    }

    // Axe 0 critical/serious on upgraded /design-system
    const axe = await new AxeBuilder({ page }).analyze();
    const critOrSerious = axe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(critOrSerious).toHaveLength(0);

    // Reduced motion keeps liquid visible and disables goo
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(page.locator('[data-goo-mode]')).toHaveAttribute('data-goo-mode', 'plain-pill');
    const waveAnim = await page
      .locator('.clar-vessel-wave-a > path')
      .first()
      .evaluate((el) => getComputedStyle(el).animationName);
    expect(waveAnim).toBe('none');
  });

  test('Gate 4: /, /login, /check & Result P2-1..P2-10, <= 6 interactions / <20s timing & Axe', async ({
    page,
  }) => {
    const gate4Dir = path.resolve(__dirname, '..', 'design-evidence', 'gate4');
    fs.mkdirSync(gate4Dir, { recursive: true });

    // 1. Landing / checks
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByText('₹2,500 = 10 work hours at ₹250/hour')).toBeVisible();
    await expect(page.getByText(/Example saving rate: ₹5,000\/month/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /How your data is handled/i })).toBeVisible();
    await expect(page.getByRole('img', { name: /Sample budget:/i })).toBeVisible();
    // Showcase Why we said this starts collapsed (P2-1)
    await expect(page.getByRole('button', { name: /Why we said this/i }).first()).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    await page.screenshot({ path: path.join(gate4Dir, 'landing-1440-light.png'), fullPage: false });

    const axeLanding = await new AxeBuilder({ page }).analyze();
    expect(axeLanding.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toHaveLength(0);

    // 2. /login split layout, CSS vessel only (zero WebGL canvas), mobile 160px band
    await page.goto('/login');
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.getByRole('img', { name: /Sample budget: 74%/i })).toBeVisible();
    await page.screenshot({ path: path.join(gate4Dir, 'login-1440-light.png'), fullPage: false });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('img', { name: /Clarity buffer: 74%/i })).toBeVisible();
    await page.screenshot({ path: path.join(gate4Dir, 'login-390-light.png'), fullPage: false });
    const axeLogin = await new AxeBuilder({ page }).analyze();
    expect(axeLogin.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toHaveLength(0);

    // 3. /check & Result: grouped categories, auto-essential, shorthand hint, <= 6 interactions / < 20s
    await page.setViewportSize({ width: 1440, height: 900 });
    const startMs = Date.now();
    await page.goto('/check');
    await expect(page.getByText('Try 500, 6k or 1.5l')).toBeVisible();
    await expect(page.getByText('Wording style')).toBeVisible();
    for (const grp of ['Everyday', 'Lifestyle', 'Travel', 'Essentials']) {
      await expect(page.getByText(grp, { exact: true }).first()).toBeVisible();
    }
    await expect(
      page.getByText(/Essential spends get a supportive result and are never marked 'Pause and reconsider'/i)
    ).toBeVisible();

    // Auto-essential turns ON when picking Rent, then OFF when picking Shopping
    await page.getByRole('radio', { name: 'Rent' }).click();
    await expect(page.locator('#essential-expense')).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('radio', { name: 'Shopping' }).click();
    await expect(page.locator('#essential-expense')).toHaveAttribute('aria-checked', 'false');

    await page.screenshot({ path: path.join(gate4Dir, 'check-form-1440-light.png'), fullPage: false });

    // First-verdict flow (1: amount, 2: category, 3: submit) <= 6 interactions & < 20s
    await page.fill('#amount', '6k');
    await expect(page.getByText('= ₹6,000')).toBeVisible();
    await page.getByRole('button', { name: /Check this spend/i }).click();

    const resultHeading = page.locator('article[aria-label="Spending check result"] h2');
    await expect(resultHeading).toBeVisible();
    const elapsedMs = Date.now() - startMs;
    expect(elapsedMs).toBeLessThan(20_000);

    // P2-10: focus moved to result heading & polite aria-live announcement populated
    await expect(resultHeading).toBeFocused();
    await expect(
      page.locator('[role="status"][aria-live="polite"]').filter({ hasText: /Result ready:/i })
    ).toHaveCount(1);

    // P2-1: Why we said this collapsed by default
    await expect(page.getByRole('button', { name: /Why we said this/i })).toHaveAttribute(
      'aria-expanded',
      'false'
    );

    // P2-7: Personal alternatives shown before illustrative benchmarks
    await expect(page.getByText('In your own numbers')).toBeVisible();
    await expect(page.getByText(/Illustrative reference benchmarks/i)).toBeVisible();

    // P2-8: Inline goal creation works for guest
    await page.getByRole('button', { name: /Set a goal/i }).click();
    await page.fill('#inline-goal-title', 'Trip fund');
    await page.fill('#inline-goal-target', '50000');
    await page.fill('#inline-goal-monthly', '5000');
    await page.getByRole('button', { name: /Save goal/i }).click();
    await expect(page.getByText(/Saved in this browser/i).first()).toBeVisible();
    await expect(page.getByRole('img', { name: /Goal vessel:/i })).toBeVisible();

    // Capture dark mode result screenshot & run Axe
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      document.documentElement.classList.add('dark');
    });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(gate4Dir, 'check-result-1440-dark.png'), fullPage: false });
    const axeResult = await new AxeBuilder({ page }).analyze();
    expect(axeResult.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toHaveLength(0);
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
    });
  });

  test('Gate 5: Insights data table, Practice P2-11, Data Sources P2-9, Goals inline delete & 360/390/768/1440 evidence', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const gate5Dir = path.resolve(__dirname, '..', 'design-evidence', 'gate5');
    fs.mkdirSync(gate5Dir, { recursive: true });

    // 1. Signed-out 360px overflow + sample preview screenshot
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/overview');
    await expect(page.getByText(/Sample data\. Yours appears after you sign in\./i)).toBeVisible();
    await checkNoOverflow(page, 360, '/overview signed-out');
    await page.screenshot({ path: path.join(gate5Dir, 'signedout-overview-360-light.png'), fullPage: false });

    // 2. Data Sources P2-9: timestamp, Refresh explanation, error state + 390px capture
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/data-sources');
    await expect(page.getByText(/Last checked:/i)).toBeVisible();
    await expect(page.getByText(/Refresh re-queries the backend source endpoint/i)).toBeVisible();
    await checkNoOverflow(page, 390, '/data-sources');
    await page.screenshot({ path: path.join(gate5Dir, 'data-sources-390-light.png'), fullPage: false });

    // 3. Practice mode P2-11: Example editable, Assumptions drawer, Save experiment + inline confirm delete, Apply to goal
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/sandbox');
    await expect(page.getByText('Example, editable').first()).toBeVisible();
    await page.getByRole('button', { name: /Assumptions/i }).click();
    await expect(page.getByRole('heading', { name: /Practice assumptions/i })).toBeVisible();
    await page.fill('#assump-order', '500');
    await page.getByRole('button', { name: /^Done$/i }).click();
    await expect(page.getByText(/~₹500 each/i)).toBeVisible();

    await page.getByRole('button', { name: /Save this experiment/i }).first().click();
    await expect(page.getByRole('heading', { name: /Saved experiments/i })).toBeVisible();
    await page.getByRole('button', { name: /Delete Order food less often/i }).click();
    await page.getByRole('button', { name: /^Confirm$/i }).click();
    await expect(page.getByRole('heading', { name: /Saved experiments/i })).toHaveCount(0);

    await page.getByRole('button', { name: /Apply this saving to a goal/i }).first().click();
    await expect(page.getByText(/browser goal draft/i)).toBeVisible();

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
    });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(gate5Dir, 'sandbox-1440-dark.png'), fullPage: false });
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
    });

    // 4. Signed-in user: Goals inline delete, Insights Data table toggle, Overview dark
    const email = `gate5-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');
    const token = await page.evaluate(() => localStorage.getItem('clar_token') || '');
    expect(token).toBeTruthy();

    await page.request.post('/api/simulate', {
      headers: { Authorization: `Bearer ${token}` },
      data: { amount: 4500, category: 'shopping', is_essential: false },
    });

    await page.goto('/goals');
    await page.getByRole('button', { name: /Add your first goal|Add goal/i }).click();
    await page.fill('#sheet-goal-title', 'Gate 5 Goal');
    await page.fill('#sheet-goal-target', '80000');
    await page.fill('#sheet-goal-saved', '20000');
    await page.fill('#sheet-goal-monthly', '5000');
    await page.getByRole('button', { name: /Save goal/i }).click();
    await expect(page.getByRole('heading', { name: 'Gate 5 Goal' })).toBeVisible();
    await page.screenshot({ path: path.join(gate5Dir, 'goals-1440-light.png'), fullPage: false });

    // Inline delete confirmation on Goals (cancel then confirm)
    await page.getByRole('button', { name: /^Delete$/i }).first().click();
    await expect(page.getByRole('button', { name: /Confirm delete/i })).toBeVisible();
    await page.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(page.getByRole('heading', { name: 'Gate 5 Goal' })).toBeVisible();
    await page.getByRole('button', { name: /^Delete$/i }).first().click();
    await page.getByRole('button', { name: /Confirm delete/i }).click();
    await expect(page.getByText(/No savings goals yet/i)).toBeVisible();

    // Insights Chart vs Data table toggle
    await page.goto('/insights');
    await page.getByRole('button', { name: /Data table/i }).click();
    await expect(page.getByRole('table').first()).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Shopping' })).toBeVisible();
    await page.screenshot({ path: path.join(gate5Dir, 'insights-table-1440-light.png'), fullPage: false });

    // Overview dark + tablet 768 overflow check
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/overview');
    await checkNoOverflow(page, 768, '/overview tablet');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
    });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(gate5Dir, 'overview-1440-dark.png'), fullPage: false });
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
    });
  });

  test('Gate 6: L5 route clip-path + rapid-click safety + h1 focus, L2 layoutId nav/tabs + tabs/ captures, T1 3D', async ({
    page,
  }) => {
    const tabsDir = path.resolve(__dirname, '..', 'design-evidence', 'tabs');
    fs.mkdirSync(tabsDir, { recursive: true });

    // 1. L5 rapid-click safety + focus moves to new h1
    await page.setViewportSize({ width: 1280, height: 840 });
    await page.goto('/');
    await page.getByRole('link', { name: 'Practice' }).first().click();
    await page.getByRole('link', { name: 'Check' }).first().click();
    await page.waitForURL('**/check');
    await expect(page.locator('main h1')).toBeFocused();

    // 2. L2 Desktop nav active pill + Wording style segmented tabs capture
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(tabsDir, 'tabs-desktop-nav.png'), fullPage: false });
    await page.getByRole('radio', { name: 'Senior' }).click();
    await expect(page.getByRole('radio', { name: 'Senior' })).toHaveAttribute('aria-checked', 'true');
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(tabsDir, 'tabs-wording-segmented.png'), fullPage: false });

    // 3. L2 Login segmented tabs capture (SPA route transition via Sign in link moves focus to new h1)
    await page.getByRole('link', { name: 'Sign in' }).first().click();
    await page.waitForURL('**/login');
    await expect(page.locator('main h1')).toBeFocused();
    await page.getByRole('button', { name: 'Create account' }).first().click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(tabsDir, 'tabs-login-segmented.png'), fullPage: false });

    // 4. L2 Mobile bottom nav active pill capture
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/sandbox');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(tabsDir, 'tabs-mobile-nav.png'), fullPage: false });

    // 5. L2 Insights segmented tabs capture
    await page.setViewportSize({ width: 1280, height: 840 });
    const email = `gate6-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');
    await page.waitForLoadState('networkidle');
    const token = await page.evaluate(() => localStorage.getItem('clar_token') || '');
    const simRes = await page.request.post('/api/simulate', {
      headers: { Authorization: `Bearer ${token}` },
      data: { amount: 2500, category: 'food', is_essential: false },
    });
    expect(simRes.status()).toBe(200);
    await page.goto('/insights');
    await page.getByRole('button', { name: /Data table/i }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(tabsDir, 'tabs-insights-segmented.png'), fullPage: false });

    // 6. T1 3D tilt clamp <= 6deg & disabled on reduced motion
    await page.goto('/');
    const tiltEl = page.locator('.tilt').first();
    await tiltEl.scrollIntoViewIfNeeded();
    const box = await tiltEl.boundingBox();
    expect(box).toBeTruthy();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.9);
      await page.waitForTimeout(100);
      const rx = await tiltEl.evaluate((el) => parseFloat(el.style.getPropertyValue('--rx') || '0'));
      const ry = await tiltEl.evaluate((el) => parseFloat(el.style.getPropertyValue('--ry') || '0'));
      expect(Math.abs(rx)).toBeLessThanOrEqual(6);
      expect(Math.abs(ry)).toBeLessThanOrEqual(6);
    }

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    const rxReduced = await page
      .locator('.tilt')
      .first()
      .evaluate((el) => el.style.getPropertyValue('--rx'));
    expect(rxReduced === '' || rxReduced === '0deg').toBe(true);
  });

  test('Gate 7: L4 Liquid cursor (Off/Ring/Liquid, default Ring, hides on inputs/reduced, FPS<50 fallback, native cursor) + T2 Parallax', async ({
    page,
    browser,
    browserName,
  }) => {
    const gate7Dir = path.resolve(__dirname, '..', 'design-evidence', 'gate7');
    fs.mkdirSync(gate7Dir, { recursive: true });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/settings');

    // Default cursor mode is Ring (Liquid OFF until selected)
    const ringRadio = page.getByRole('radio', { name: 'Ring' });
    const liquidRadio = page.getByRole('radio', { name: 'Liquid' });
    const offRadio = page.getByRole('radio', { name: 'Off' });
    await expect(ringRadio).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('[data-cursor-mode]')).toHaveAttribute('data-cursor-mode', 'ring');

    // Select Liquid and verify goo layer contains only cursor circles on Chromium, and falls back safely on WebKit
    await liquidRadio.click();
    await expect(liquidRadio).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('[data-cursor-mode]')).toHaveAttribute('data-cursor-mode', 'liquid');
    if (browserName === 'webkit') {
      await expect(page.locator('[data-cursor-mode] .clar-goo-layer')).toHaveCount(0);
    } else {
      const gooText = await page.locator('[data-cursor-mode] .clar-goo-layer').innerText();
      expect(gooText.trim()).toBe('');
    }
    await page.screenshot({ path: path.join(gate7Dir, 'settings-cursor-modes.png'), fullPage: false });

    // Native cursor stays visible & cursor guide hides on text inputs
    await page.goto('/check');
    const nativeCursor = await page.evaluate(() => getComputedStyle(document.body).cursor);
    expect(nativeCursor).not.toBe('none');
    const amountBox = await page.locator('#amount').boundingBox();
    expect(amountBox).toBeTruthy();
    if (amountBox) {
      await page.mouse.move(amountBox.x + 20, amountBox.y + 20);
      await page.waitForTimeout(180);
      const opacityOverInput = await page
        .locator('[data-cursor-mode]')
        .evaluate((el) => getComputedStyle(el).opacity);
      expect(opacityOverInput).toBe('0');
    }

    // Off mode disables cursor element
    await page.goto('/settings');
    await offRadio.click();
    await expect(page.locator('[data-cursor-mode]')).toHaveCount(0);

    // Reduced motion disables both cursor and T2 parallax
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('[data-cursor-mode]')).toHaveCount(0);
    await expect(page.locator('.atmo')).toHaveAttribute('data-parallax', 'disabled');

    // Reset reduced motion & verify T2 desktop parallax updates --clar-px / --clar-py
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(page.locator('.atmo')).toHaveAttribute('data-parallax', 'active');
    await page.mouse.move(1300, 750);
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Math.abs(
              parseFloat(
                getComputedStyle(document.documentElement).getPropertyValue('--clar-px') || '0'
              )
            )
          ),
        { timeout: 3000 }
      )
      .toBeGreaterThan(0.1);
    await page.screenshot({ path: path.join(gate7Dir, 'landing-parallax-1440.png'), fullPage: false });

    // Coarse pointer / mobile disables T2 parallax and cursor
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const mobilePage = await mobileCtx.newPage();
    await mobilePage.goto('/');
    await expect(mobilePage.locator('.atmo')).toHaveAttribute('data-parallax', 'disabled');
    await expect(mobilePage.locator('[data-cursor-mode]')).toHaveCount(0);
    await mobileCtx.close();

    // Sustained FPS < 50 triggers automatic Liquid -> Ring fallback
    const slowCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await slowCtx.addInitScript(() => {
      localStorage.setItem('clar_cursor', 'liquid');
      let fakeNow = 1000;
      const origRaf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb: FrameRequestCallback) =>
        origRaf(() => {
          fakeNow += 32; // ~31 fps (< 50 fps threshold)
          cb(fakeNow);
        });
    });
    const slowPage = await slowCtx.newPage();
    await slowPage.goto('/settings');
    await expect(slowPage.locator('[data-cursor-mode="liquid"]')).toBeVisible();
    for (let i = 0; i < 30; i++) {
      await slowPage.mouse.move(200 + i * 15, 220 + i * 5);
      await slowPage.waitForTimeout(16);
    }
    await expect(slowPage.locator('[data-cursor-effective]')).toHaveAttribute(
      'data-cursor-effective',
      'ring',
      { timeout: 5000 }
    );
    await slowCtx.close();
  });
});
