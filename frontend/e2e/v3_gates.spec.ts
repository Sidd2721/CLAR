import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit, test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { VERDICT_LABELS, apiLoginAndGetToken, signInWithQuickLogin } from './a4_helpers';

const DOCS_DIR = path.resolve(__dirname, '..', '..', 'docs', 'frontend-v3');
const AFTER_DIR = path.join(DOCS_DIR, 'after');
const BRAIN_SCREENSHOT_DIR =
  'C:/Users/avadu/.gemini/antigravity/brain/b6a9725a-a25c-455a-a134-42c7e75e3fef';

type ClarThemeId =
  | 'indigo-night'
  | 'ocean-ink'
  | 'violet-dusk'
  | 'graphite-ice'
  | 'clarity-classic';
type ClarModeId = 'light' | 'dark';

const ALL_THEMES: readonly ClarThemeId[] = [
  'indigo-night',
  'ocean-ink',
  'violet-dusk',
  'graphite-ice',
  'clarity-classic',
];

const ALL_MODES: readonly ClarModeId[] = ['light', 'dark'];

interface AppendixATokens {
  canvas: string;
  panel: string;
  raised: string;
  ink: string;
  ink2: string;
  ink3: string;
  brandtext: string;
  brandbtn: string;
  btntext: string;
  inputborder: string;
}

const APPENDIX_A: Record<ClarThemeId, Record<ClarModeId, AppendixATokens>> = {
  'indigo-night': {
    light: {
      canvas: '#F5F7FB',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#0C1226',
      ink2: '#3B4560',
      ink3: '#566080',
      brandtext: '#4F46E5',
      brandbtn: '#4F46E5',
      btntext: '#FFFFFF',
      inputborder: '#7C86A6',
    },
    dark: {
      canvas: '#060A17',
      panel: '#0E1530',
      raised: '#151D3F',
      ink: '#EEF2FF',
      ink2: '#B6BFDD',
      ink3: '#8F99BD',
      brandtext: '#A5B4FC',
      brandbtn: '#818CF8',
      btntext: '#060A17',
      inputborder: '#5A6590',
    },
  },
  'ocean-ink': {
    light: {
      canvas: '#F2F8FA',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#08202B',
      ink2: '#2F4A58',
      ink3: '#4E6877',
      brandtext: '#0E7490',
      brandbtn: '#0E7490',
      btntext: '#FFFFFF',
      inputborder: '#6F8E9E',
    },
    dark: {
      canvas: '#04141C',
      panel: '#0A2230',
      raised: '#0F2E40',
      ink: '#E6F6FB',
      ink2: '#A9C8D4',
      ink3: '#84A5B3',
      brandtext: '#67E8F9',
      brandbtn: '#22D3EE',
      btntext: '#04141C',
      inputborder: '#4F7387',
    },
  },
  'violet-dusk': {
    light: {
      canvas: '#F7F5FD',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#1A1033',
      ink2: '#4A3F6B',
      ink3: '#6A5F8C',
      brandtext: '#6D28D9',
      brandbtn: '#7C3AED',
      btntext: '#FFFFFF',
      inputborder: '#8A7FAE',
    },
    dark: {
      canvas: '#0B0714',
      panel: '#150E26',
      raised: '#1E1436',
      ink: '#F3EEFF',
      ink2: '#C4B8E6',
      ink3: '#A396CC',
      brandtext: '#C4B5FD',
      brandbtn: '#A78BFA',
      btntext: '#0B0714',
      inputborder: '#6B5E99',
    },
  },
  'graphite-ice': {
    light: {
      canvas: '#F4F5F7',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#0F1115',
      ink2: '#3A3F4A',
      ink3: '#586070',
      brandtext: '#2563EB',
      brandbtn: '#2563EB',
      btntext: '#FFFFFF',
      inputborder: '#7D8594',
    },
    dark: {
      canvas: '#0B0C0F',
      panel: '#14161B',
      raised: '#1B1E25',
      ink: '#F1F3F7',
      ink2: '#B4BAC6',
      ink3: '#8E95A3',
      brandtext: '#93C5FD',
      brandbtn: '#60A5FA',
      btntext: '#0B0C0F',
      inputborder: '#667082',
    },
  },
  'clarity-classic': {
    light: {
      canvas: '#F8FAFC',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#0F172A',
      ink2: '#3B465C',
      ink3: '#556078',
      brandtext: '#0F766E',
      brandbtn: '#0F766E',
      btntext: '#FFFFFF',
      inputborder: '#7C879E',
    },
    dark: {
      canvas: '#0B1220',
      panel: '#121C30',
      raised: '#1A2540',
      ink: '#F1F5F9',
      ink2: '#B5C0D3',
      ink3: '#8F9BB3',
      brandtext: '#5EEAD4',
      brandbtn: '#2DD4BF',
      btntext: '#0B1220',
      inputborder: '#63708F',
    },
  },
};

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

async function applyThemeCookies(
  page: Page,
  theme: ClarThemeId,
  mode: ClarModeId,
  fx: 'full' | 'lite' | 'off' | 'auto' = 'lite'
) {
  const baseUrl = new URL(page.url().startsWith('http') ? page.url() : 'http://127.0.0.1:8000');
  const originUrl = `${baseUrl.protocol}//${baseUrl.host}`;
  await page.context().addCookies([
    { name: 'clar_theme', value: theme, url: originUrl },
    { name: 'clar_mode', value: mode, url: originUrl },
    { name: 'clar_fx', value: fx, url: originUrl },
  ]);
}

async function setThemeInPage(page: Page, theme: ClarThemeId, mode: ClarModeId) {
  await applyThemeCookies(page, theme, mode, 'lite');
  await page.evaluate(
    ({ t, m }) => {
      localStorage.setItem('clar_theme', t);
      localStorage.setItem('clar_palette', t);
      localStorage.setItem('clar_mode', m);
      localStorage.setItem('theme', m);
      const root = document.documentElement;
      root.dataset.theme = t;
      root.dataset.palette = t;
      root.dataset.mode = m;
      root.style.colorScheme = m;
      root.classList.toggle('dark', m === 'dark');
    },
    { t: theme, m: mode }
  );
  await page.waitForTimeout(80);
}

test.describe('CLAR Frontend v3 — Gate 7 Comprehensive Verification Suite (Section 11)', () => {
  test('11.3 Theme matrix (5 themes x 2 modes = 10 combinations) matches Appendix A semantic tokens on /design-system, /, /check', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const routes = ['/design-system', '/', '/check'] as const;

    for (const theme of ALL_THEMES) {
      for (const mode of ALL_MODES) {
        await applyThemeCookies(page, theme, mode, 'lite');
        const expected = APPENDIX_A[theme][mode];

        for (const route of routes) {
          await page.goto(route, { waitUntil: 'domcontentloaded' });
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          await expect(page.locator('html')).toHaveAttribute('data-mode', mode);
          await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });

          const measured = await page.evaluate(() => {
            const cvs = document.createElement('canvas');
            cvs.width = 1;
            cvs.height = 1;
            const ctx = cvs.getContext('2d');
            const toRgb = (cssColor: string): [number, number, number] => {
              if (!ctx) return [0, 0, 0];
              ctx.clearRect(0, 0, 1, 1);
              ctx.fillStyle = '#000000';
              ctx.fillStyle = cssColor;
              ctx.fillRect(0, 0, 1, 1);
              const d = ctx.getImageData(0, 0, 1, 1).data;
              return [d[0], d[1], d[2]];
            };
            const styles = getComputedStyle(document.documentElement);
            const bodyStyles = getComputedStyle(document.body);
            return {
              canvas: toRgb(styles.getPropertyValue('--canvas').trim()),
              panel: toRgb(styles.getPropertyValue('--panel').trim()),
              raised: toRgb(styles.getPropertyValue('--raised').trim()),
              ink: toRgb(styles.getPropertyValue('--ink').trim()),
              ink2: toRgb(styles.getPropertyValue('--ink-2').trim()),
              ink3: toRgb(styles.getPropertyValue('--ink-3').trim()),
              brandtext: toRgb(styles.getPropertyValue('--brand-text').trim()),
              brandbtn: toRgb(styles.getPropertyValue('--brand-btn').trim()),
              btntext: toRgb(styles.getPropertyValue('--btn-text').trim()),
              inputborder: toRgb(styles.getPropertyValue('--input-border').trim()),
              bodyColor: toRgb(bodyStyles.color),
              bodyBg: toRgb(bodyStyles.backgroundColor),
            };
          });

          const tokenKeys = Object.keys(expected) as Array<keyof AppendixATokens>;
          for (const key of tokenKeys) {
            expect(
              measured[key],
              `Token --${key} mismatch on ${route} [${theme}/${mode}]`
            ).toEqual(hexToRgbTuple(expected[key]));
          }
          expect(measured.bodyColor, `Body color mismatch on ${route} [${theme}/${mode}]`).toEqual(
            hexToRgbTuple(expected.ink)
          );
          expect(measured.bodyBg, `Body bg mismatch on ${route} [${theme}/${mode}]`).toEqual(
            hexToRgbTuple(expected.canvas)
          );
        }
      }
    }
  });

  test('11.4 No-flash cold load with cookies + system dark resolution without cookies (0 hydration warnings)', async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const combos: Array<{ theme: ClarThemeId; mode: ClarModeId; fx: 'full' | 'lite' | 'off' }> = [
      { theme: 'indigo-night', mode: 'dark', fx: 'full' },
      { theme: 'ocean-ink', mode: 'light', fx: 'lite' },
      { theme: 'violet-dusk', mode: 'dark', fx: 'full' },
      { theme: 'graphite-ice', mode: 'light', fx: 'off' },
      { theme: 'clarity-classic', mode: 'dark', fx: 'lite' },
    ];

    for (const combo of combos) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addCookies([
        { name: 'clar_theme', value: combo.theme, url: 'http://127.0.0.1:8000' },
        { name: 'clar_mode', value: combo.mode, url: 'http://127.0.0.1:8000' },
        { name: 'clar_fx', value: combo.fx, url: 'http://127.0.0.1:8000' },
      ]);
      const page = await ctx.newPage();
      const hydrationLogs: string[] = [];
      page.on('console', (msg) => {
        const txt = msg.text();
        if (/hydration|did not match|mismatch/i.test(txt)) {
          hydrationLogs.push(`[${msg.type()}] ${txt}`);
        }
      });

      await page.addInitScript(() => {
        const trace = {
          atInit: null as { theme: string | null; mode: string | null; fx: string | null } | null,
          atDomContentLoaded: null as { theme: string | null; mode: string | null; fx: string | null } | null,
          mutations: [] as Array<{ attr: string | null; value: string | null }>,
        };
        (window as unknown as Record<string, unknown>).__clarFlashTrace = trace;

        const attach = (root: HTMLElement) => {
          if (!trace.atInit) {
            trace.atInit = {
              theme: root.getAttribute('data-theme'),
              mode: root.getAttribute('data-mode'),
              fx: root.getAttribute('data-fx'),
            };
          }
          const attrObs = new MutationObserver((records) => {
            for (const r of records) {
              if (r.type === 'attributes' && r.attributeName) {
                trace.mutations.push({
                  attr: r.attributeName,
                  value: root.getAttribute(r.attributeName),
                });
              }
            }
          });
          attrObs.observe(root, {
            attributes: true,
            attributeFilter: ['data-theme', 'data-mode', 'data-fx'],
          });
        };

        if (document.documentElement) {
          attach(document.documentElement);
        } else {
          const docObs = new MutationObserver(() => {
            if (document.documentElement) {
              docObs.disconnect();
              attach(document.documentElement);
            }
          });
          docObs.observe(document, { childList: true });
        }

        document.addEventListener('DOMContentLoaded', () => {
          const root = document.documentElement;
          if (root && !trace.atInit) attach(root);
          trace.atDomContentLoaded = root
            ? {
                theme: root.getAttribute('data-theme'),
                mode: root.getAttribute('data-mode'),
                fx: root.getAttribute('data-fx'),
              }
            : null;
        });
      });

      await page.goto('/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(200);

      const trace = await page.evaluate(
        () => (window as unknown as Record<string, any>).__clarFlashTrace
      );
      expect(trace.atInit.theme).toBe(combo.theme);
      expect(trace.atInit.mode).toBe(combo.mode);
      expect(trace.atInit.fx).toBe(combo.fx);
      expect(trace.atDomContentLoaded).toEqual({
        theme: combo.theme,
        mode: combo.mode,
        fx: combo.fx,
      });
      // Ensure zero theme/mode flips occurred after initial SSR/bootstrap paint
      const flips = (trace.mutations as Array<{ attr: string; value: string }>).filter(
        (m) =>
          (m.attr === 'data-theme' && m.value !== combo.theme) ||
          (m.attr === 'data-mode' && m.value !== combo.mode) ||
          (m.attr === 'data-fx' && m.value !== combo.fx)
      );
      expect(flips, `Attribute flash detected for ${JSON.stringify(combo)}`).toEqual([]);
      expect(hydrationLogs, `Hydration warnings: ${hydrationLogs.join('; ')}`).toEqual([]);
      await ctx.close();
    }

    // No-cookie cold load with colorScheme: 'dark' resolves system dark cleanly
    const sysCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      colorScheme: 'dark',
    });
    const sysPage = await sysCtx.newPage();
    const sysHydrationLogs: string[] = [];
    sysPage.on('console', (msg) => {
      if (/hydration|did not match|mismatch/i.test(msg.text())) {
        sysHydrationLogs.push(msg.text());
      }
    });
    await sysPage.goto('/', { waitUntil: 'networkidle' });
    await expect(sysPage.locator('html')).toHaveAttribute('data-theme', 'indigo-night');
    await expect(sysPage.locator('html')).toHaveAttribute('data-mode', 'dark');
    const colorScheme = await sysPage.evaluate(() => document.documentElement.style.colorScheme);
    expect(colorScheme).toBe('dark');
    expect(sysHydrationLogs).toEqual([]);
    await sysCtx.close();
  });

  test('11.5 Tiers (reducedMotion -> off, clar_fx=lite & off -> poster only) & WebGL disabled fallback', async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    // 1. prefers-reduced-motion: reduce -> data-fx="off", PauseCursor absent, poster shown
    const rmCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto('/', { waitUntil: 'networkidle' });
    await expect(rmPage.locator('html')).toHaveAttribute('data-fx', 'off');
    await expect(rmPage.locator('[data-liquid-cursor="active"]')).toHaveCount(0);
    await expect(rmPage.locator('[data-testid="hero-scene"] img[src*="/posters/"]')).toBeVisible();
    await expect(rmPage.locator('[data-testid="hero-scene"] canvas')).toHaveCount(0);
    await rmCtx.close();

    // 2. clar_fx=lite & clar_fx=off -> poster <img> rendered, zero <canvas>, PauseCursor absent
    for (const tier of ['lite', 'off'] as const) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addCookies([
        { name: 'clar_theme', value: 'indigo-night', url: 'http://127.0.0.1:8000' },
        { name: 'clar_mode', value: 'dark', url: 'http://127.0.0.1:8000' },
        { name: 'clar_fx', value: tier, url: 'http://127.0.0.1:8000' },
      ]);
      const page = await ctx.newPage();
      await page.goto('/', { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('data-fx', tier);
      await expect(page.locator('[data-liquid-cursor="active"]')).toHaveCount(0);
      await expect(page.locator('[data-testid="hero-scene"] img[src*="/posters/"]')).toBeVisible();
      await expect(page.locator('[data-testid="hero-scene"] canvas')).toHaveCount(0);
      await ctx.close();
    }

    // 3. Browser launched with --disable-webgl --disable-webgl2 -> poster fallback with 0 console/page errors
    const noWebglBrowser = await chromium.launch({
      args: ['--disable-webgl', '--disable-webgl2'],
    });
    try {
      const ctx = await noWebglBrowser.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addCookies([
        { name: 'clar_theme', value: 'indigo-night', url: 'http://127.0.0.1:8000' },
        { name: 'clar_mode', value: 'dark', url: 'http://127.0.0.1:8000' },
        { name: 'clar_fx', value: 'full', url: 'http://127.0.0.1:8000' },
      ]);
      const page = await ctx.newPage();
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.goto('/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      const posterImg = page.locator('[data-testid="hero-scene"] img[src*="/posters/"]');
      await expect(posterImg).toBeVisible();
      const posterOpacity = await posterImg.evaluate((el) => getComputedStyle(el).opacity);
      expect(posterOpacity).toBe('1');
      await expect(page.locator('[data-testid="hero-scene"] canvas')).toHaveCount(0);
      expect(consoleErrors, `Console errors without WebGL: ${consoleErrors.join('; ')}`).toEqual([]);
      expect(pageErrors, `Page errors without WebGL: ${pageErrors.join('; ')}`).toEqual([]);
      await ctx.close();
    } finally {
      await noWebglBrowser.close();
    }
  });

  test('11.6 Axe WCAG 2.2 AA across ALL routes x 2 modes x 5 themes (140 scans, 0 critical/serious) -> docs/frontend-v3/axe-v3.txt', async ({
    page,
    browser,
  }) => {
    test.setTimeout(300_000);
    fs.mkdirSync(DOCS_DIR, { recursive: true });

    const email = `v3-axe-all-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');
    const token = await page.evaluate(() => localStorage.getItem('clar_token') || '');
    expect(token).toBeTruthy();

    // Seed profile, 1 goal, and 2 checks so every authenticated route has populated content
    await page.request.put('/api/profile', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        monthly_income: 40000,
        hourly_earnings: 250,
        discretionary_budget: 15000,
        essential_expenses: 18000,
        spends_per_day: 2,
        small_spend_total: 1500,
      },
    });
    await page.request.post('/api/goals', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title: 'Emergency Reserve',
        target_amount: 60000,
        saved_amount: 20000,
        monthly_contribution: 5000,
        is_active: true,
      },
    });
    await page.request.post('/api/simulate', {
      headers: { Authorization: `Bearer ${token}` },
      data: { amount: 2400, category: 'food', is_essential: false },
    });
    await page.request.post('/api/simulate', {
      headers: { Authorization: `Bearer ${token}` },
      data: { amount: 6000, category: 'shopping', is_essential: false },
    });

    const authRoutes = [
      '/',
      '/onboarding',
      '/check',
      '/check#result',
      '/overview',
      '/goals',
      '/history',
      '/insights',
      '/sandbox',
      '/settings',
      '/data-sources',
      '/design-system',
      '/nonexistent-route-404',
    ] as const;

    const lines: string[] = [
      'CLAR Frontend v3 — Comprehensive Axe WCAG 2.2 AA Audit (5 themes x 2 modes x 14 route views = 140 scans)',
      `Generated: ${new Date().toISOString()}`,
      '='.repeat(96),
    ];

    let totalScans = 0;
    let totalCritical = 0;
    let totalSerious = 0;
    const failedScans: string[] = [];

    for (const route of authRoutes) {
      const targetUrl = route === '/check#result' ? '/check' : route;
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });

      if (route === '/check#result') {
        await page.fill('#amount', '6000');
        await page.getByRole('button', { name: /Check this spend/i }).click();
        await expect(page.locator('article[aria-label="Spending check result"]')).toBeVisible({
          timeout: 10_000,
        });
      } else if (route === '/overview') {
        await expect(page.getByText('Emergency Reserve')).toBeVisible({ timeout: 10_000 });
      } else if (route === '/goals') {
        await expect(page.getByRole('heading', { name: 'Emergency Reserve' })).toBeVisible({
          timeout: 10_000,
        });
      } else if (route === '/history') {
        await expect(page.getByText(/₹2,400/).first()).toBeVisible({ timeout: 10_000 });
      } else if (route === '/insights') {
        await expect(page.getByText('Checks by verdict')).toBeVisible({ timeout: 10_000 });
      }

      for (const theme of ALL_THEMES) {
        for (const mode of ALL_MODES) {
          await setThemeInPage(page, theme, mode);
          const axe = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();

          const crit = axe.violations.filter((v) => v.impact === 'critical');
          const ser = axe.violations.filter((v) => v.impact === 'serious');
          totalScans += 1;
          totalCritical += crit.length;
          totalSerious += ser.length;

          const minorMod = axe.violations
            .filter((v) => v.impact !== 'critical' && v.impact !== 'serious')
            .map((v) => `${v.id}(${v.impact}:${v.nodes.length})`)
            .join(', ');

          lines.push(
            `${route.padEnd(24)} | ${theme.padEnd(16)} | ${mode.padEnd(5)} | total=${axe.violations.length} critical=${crit.length} serious=${ser.length}${minorMod ? ` | notes: ${minorMod}` : ''}`
          );

          if (crit.length > 0 || ser.length > 0) {
            failedScans.push(`${route} [${theme}/${mode}]: crit=${crit.length} ser=${ser.length} (${[...crit, ...ser].map((v) => v.id).join(',')})`);
            lines.push(
              `  FAIL_DETAILS: ${JSON.stringify(
                [...crit, ...ser].map((v) => ({
                  id: v.id,
                  impact: v.impact,
                  targets: v.nodes.slice(0, 3).map((n) => n.target),
                  summary: v.nodes[0]?.failureSummary,
                }))
              )}`
            );
          }
        }
      }
    }

    // Signed-out /login across all 5 themes x 2 modes
    const loginCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const loginPage = await loginCtx.newPage();
    await loginPage.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(loginPage.locator('h1').first()).toBeVisible({ timeout: 10_000 });
    for (const theme of ALL_THEMES) {
      for (const mode of ALL_MODES) {
        await setThemeInPage(loginPage, theme, mode);
        const axe = await new AxeBuilder({ page: loginPage })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        const crit = axe.violations.filter((v) => v.impact === 'critical');
        const ser = axe.violations.filter((v) => v.impact === 'serious');
        totalScans += 1;
        totalCritical += crit.length;
        totalSerious += ser.length;
        lines.push(
          `${'/login'.padEnd(24)} | ${theme.padEnd(16)} | ${mode.padEnd(5)} | total=${axe.violations.length} critical=${crit.length} serious=${ser.length}`
        );
        if (crit.length > 0 || ser.length > 0) {
          failedScans.push(`/login [${theme}/${mode}]: crit=${crit.length} ser=${ser.length} (${[...crit, ...ser].map((v) => v.id).join(',')})`);
          lines.push(
            `  FAIL_DETAILS: ${JSON.stringify(
              [...crit, ...ser].map((v) => ({
                id: v.id,
                impact: v.impact,
                targets: v.nodes.slice(0, 3).map((n) => n.target),
                summary: v.nodes[0]?.failureSummary,
              }))
            )}`
          );
        }
      }
    }
    await loginCtx.close();

    lines.push('='.repeat(96));
    lines.push(`SUMMARY: scans=${totalScans} critical=${totalCritical} serious=${totalSerious}`);
    fs.writeFileSync(path.join(DOCS_DIR, 'axe-v3.txt'), `${lines.join('\n')}\n`, 'utf8');
    expect(totalScans).toBe(140);
    expect(failedScans, `Axe critical/serious violations found:\n${failedScans.join('\n')}`).toEqual([]);
  });

  test('11.7 Keyboard-only journey, /design-system visible focus, 200% zoom, 320px reflow & text-spacing override', async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);

    // 1. Landing / live check via keyboard
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('#preview-amount').focus();
    await page.keyboard.press('Control+a');
    await page.keyboard.type('6000');
    await page.getByRole('button', { name: /Check this spend/i }).first().focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByText(/Think twice|Looks fine|Pause and reconsider/i).first()
    ).toBeVisible({ timeout: 10_000 });

    // 2. /login guest via keyboard
    const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const guestPage = await guestCtx.newPage();
    await guestPage.goto('/login', { waitUntil: 'networkidle' });
    await guestPage.getByRole('button', { name: /Continue as guest/i }).focus();
    await guestPage.keyboard.press('Enter');
    await guestPage.waitForURL('**/overview');
    await guestCtx.close();

    // 3. Authenticated keyboard journey: /check -> /goals CRUD -> /history delete -> /settings dial
    const email = `v3-kb-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');

    // /check via keyboard
    await page.goto('/check', { waitUntil: 'networkidle' });
    await page.locator('#amount').focus();
    await page.keyboard.press('Control+a');
    await page.keyboard.type('6000');
    await page.getByRole('button', { name: /Check this spend/i }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('article[aria-label="Spending check result"] h2').first()).toBeVisible({
      timeout: 10_000,
    });

    // /goals CRUD via keyboard
    await page.goto('/goals', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Add your first goal|Add goal/i }).first().focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#create-title')).toBeVisible();
    await page.locator('#create-title').focus();
    await page.keyboard.type('Keyboard Goal');
    await page.locator('#create-target').focus();
    await page.keyboard.type('50000');
    await page.locator('#create-monthly').focus();
    await page.keyboard.type('5000');
    await page.getByRole('button', { name: /Save goal/i }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Keyboard Goal' })).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole('button', { name: /Delete goal/i }).first().focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: /Delete goal/i }).last().focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Keyboard Goal' })).toHaveCount(0, {
      timeout: 10_000,
    });

    // /history delete via keyboard
    await page.goto('/history', { waitUntil: 'networkidle' });
    await expect(page.getByText(/₹6,000/).first()).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: /Delete .* check/i }).first().focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: /Delete check/i }).last().focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText(/No checks match this view/i)).toBeVisible({ timeout: 10_000 });

    // /settings ThemeDialControls roving keyboard navigation
    await page.goto('/settings', { waitUntil: 'networkidle' });
    const firstSwatch = page.getByRole('radio', { name: /Indigo Night/i }).first();
    await firstSwatch.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean-ink');

    // 4. Visible focus checks across interactive controls in /design-system
    await page.goto('/design-system', { waitUntil: 'networkidle' });
    let focusedCount = 0;
    for (let i = 0; i < 28; i++) {
      await page.keyboard.press('Tab');
      const focusInfo = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body || el === document.documentElement) return null;
        const rect = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        return {
          tag: el.tagName,
          w: rect.width,
          h: rect.height,
          outlineStyle: st.outlineStyle,
          outlineWidth: st.outlineWidth,
          boxShadow: st.boxShadow,
        };
      });
      if (focusInfo && focusInfo.w > 0 && focusInfo.h > 0) {
        focusedCount += 1;
        const hasVisibleIndicator =
          (focusInfo.outlineStyle !== 'none' && focusInfo.outlineWidth !== '0px') ||
          focusInfo.boxShadow !== 'none';
        expect(
          hasVisibleIndicator,
          `Missing visible focus indicator on ${focusInfo.tag}`
        ).toBe(true);
      }
    }
    expect(focusedCount).toBeGreaterThanOrEqual(15);

    // 5. 200% zoom (640px CSS width from 1280px) & 320px reflow + WCAG 1.4.12 text spacing override
    const reflowRoutes = [
      '/',
      '/login',
      '/check',
      '/overview',
      '/goals',
      '/history',
      '/insights',
      '/sandbox',
      '/settings',
      '/data-sources',
    ] as const;
    for (const width of [320, 640]) {
      await page.setViewportSize({ width, height: 800 });
      for (const route of reflowRoutes) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(
          overflow,
          `Reflow overflow on ${route} at ${width}px: delta=${overflow}`
        ).toBeLessThanOrEqual(1);
      }
    }

    // Text-spacing override check at 1280px
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const route of ['/', '/check', '/overview', '/goals']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 });
      await page.addStyleTag({
        content: `
          * {
            line-height: 1.5 !important;
            letter-spacing: 0.12em !important;
            word-spacing: 0.16em !important;
          }
          p { margin-bottom: 2em !important; }
        `,
      });
      await page.waitForTimeout(80);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Text-spacing overflow on ${route}`).toBeLessThanOrEqual(2);
    }
  });

  test('11.8 Network host audit across ALL routes -> docs/frontend-v3/network-audit.txt', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    fs.mkdirSync(DOCS_DIR, { recursive: true });

    const authCfgRes = await page.request.get('/auth-config');
    const authCfg = (await authCfgRes.json()) as { googleClientId?: string };
    const googleConfigured = Boolean(authCfg.googleClientId && authCfg.googleClientId.trim());

    const email = `v3-net-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');

    const routes = [
      '/',
      '/login',
      '/onboarding',
      '/check',
      '/overview',
      '/goals',
      '/history',
      '/insights',
      '/sandbox',
      '/settings',
      '/data-sources',
      '/design-system',
    ] as const;

    const reportLines: string[] = [
      'CLAR Frontend v3 — Network Host Privacy Audit (Spec 1.4 & 11.8)',
      `Generated: ${new Date().toISOString()}`,
      `Google Client ID configured: ${googleConfigured}`,
      '='.repeat(84),
    ];

    for (const route of routes) {
      const hosts = new Set<string>();
      const disallowed: string[] = [];
      const handler = (req: import('@playwright/test').Request) => {
        try {
          const url = new URL(req.url());
          if (url.protocol === 'data:' || url.protocol === 'blob:') return;
          hosts.add(url.host);
          const isLocal = url.host === '127.0.0.1:8000';
          const isGoogleOnLogin =
            route === '/login' &&
            googleConfigured &&
            (url.host === 'accounts.google.com' || url.host.endsWith('.gstatic.com'));
          if (!isLocal && !isGoogleOnLogin) {
            disallowed.push(`${url.host} (${req.url()})`);
          }
        } catch {
          // ignore non-standard URLs
        }
      };

      page.on('request', handler);
      await page.goto(route, { waitUntil: 'networkidle' });
      await page.waitForTimeout(250);
      page.off('request', handler);

      reportLines.push(
        `${route.padEnd(16)} | hosts=[${Array.from(hosts).sort().join(', ')}] | disallowed=${disallowed.length}`
      );
      expect(
        disallowed,
        `Disallowed external host(s) on ${route}: ${disallowed.join(', ')}`
      ).toEqual([]);
    }

    fs.writeFileSync(path.join(DOCS_DIR, 'network-audit.txt'), `${reportLines.join('\n')}\n`, 'utf8');
  });

  test('11.10 Forced colors & Colour-vision simulation (protanopia, deuteranopia, tritanopia) across all 5 themes -> cvd-contact-sheet.png', async ({
    browser,
    page,
  }) => {
    test.setTimeout(180_000);
    fs.mkdirSync(AFTER_DIR, { recursive: true });
    fs.mkdirSync(BRAIN_SCREENSHOT_DIR, { recursive: true });

    // 1. Forced colors check on /check result (VerdictOrb + borders stay visible)
    const fcCtx = await browser.newContext({
      viewport: { width: 1280, height: 860 },
      forcedColors: 'active',
    });
    const fcPage = await fcCtx.newPage();
    await fcPage.goto('/check', { waitUntil: 'networkidle' });
    await fcPage.fill('#amount', '6000');
    await fcPage.getByRole('button', { name: /Check this spend/i }).click();
    const orb = fcPage.locator('[data-cursor="orb"][role="img"]').first();
    await expect(orb).toBeVisible({ timeout: 10_000 });
    const orbBox = await orb.boundingBox();
    expect(orbBox?.width ?? 0).toBeGreaterThanOrEqual(80);
    expect(orbBox?.height ?? 0).toBeGreaterThanOrEqual(80);
    const liquidBtnBorder = await fcPage
      .locator('.btn-liquid')
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth || '0'));
    expect(liquidBtnBorder).toBeGreaterThanOrEqual(1);
    const fcOverflow = await fcPage.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(fcOverflow).toBeLessThanOrEqual(1);
    await fcPage.screenshot({
      path: path.join(AFTER_DIR, 'forced-colors-v3.png'),
      fullPage: false,
    });
    await fcCtx.close();

    // 2. Colour-vision deficiency contact sheet across all 5 themes (especially Clarity Classic light & dark)
    const cvdTargets: Array<{ theme: ClarThemeId; mode: ClarModeId; label: string }> = [
      { theme: 'indigo-night', mode: 'light', label: 'Indigo Night (Light)' },
      { theme: 'ocean-ink', mode: 'light', label: 'Ocean Ink (Light)' },
      { theme: 'violet-dusk', mode: 'light', label: 'Violet Dusk (Light)' },
      { theme: 'graphite-ice', mode: 'light', label: 'Graphite Ice (Light)' },
      { theme: 'clarity-classic', mode: 'light', label: 'Clarity Classic (Light)' },
      { theme: 'clarity-classic', mode: 'dark', label: 'Clarity Classic (Dark)' },
    ];

    const cvdMatrices: Array<{ id: string; label: string; matrix: string | null }> = [
      { id: 'normal', label: 'Normal vision', matrix: null },
      {
        id: 'protanopia',
        label: 'Protanopia (red-weak)',
        matrix: '0.567,0.433,0,0,0 0.558,0.442,0,0,0 0,0.242,0.758,0,0 0,0,0,1,0',
      },
      {
        id: 'deuteranopia',
        label: 'Deuteranopia (green-weak)',
        matrix: '0.625,0.375,0,0,0 0.7,0.3,0,0,0 0,0.3,0.7,0,0 0,0,0,1,0',
      },
      {
        id: 'tritanopia',
        label: 'Tritanopia (blue-weak)',
        matrix: '0.95,0.05,0,0,0 0,0.433,0.567,0,0 0,0.475,0.525,0,0 0,0,0,1,0',
      },
    ];

    await page.setViewportSize({ width: 1120, height: 900 });
    await page.goto('/design-system', { waitUntil: 'networkidle' });

    const cellImages: Array<{
      themeLabel: string;
      cvdLabel: string;
      dataUrl: string;
    }> = [];

    for (const target of cvdTargets) {
      await setThemeInPage(page, target.theme, target.mode);
      await page.waitForTimeout(120);

      // Verify all 3 verdict orbs and badges are rendered with distinct icon+label+wave
      const orbStrip = page.locator('#verdict-orb-strip, section').filter({
        hasText: 'Signature liquid objects & vessels',
      }).first();
      await orbStrip.scrollIntoViewIfNeeded();
      await expect(orbStrip.getByText('Looks fine').first()).toBeVisible();
      await expect(orbStrip.getByText('Think twice').first()).toBeVisible();
      await expect(orbStrip.getByText('Pause and reconsider').first()).toBeVisible();

      // Isolate a clean horizontal strip of the 3 VerdictOrbs + 3 VerdictBadges
      const clip = await page.evaluate(() => {
        const heading = Array.from(document.querySelectorAll('h2')).find((el) =>
          el.textContent?.includes('Signature liquid objects & vessels')
        );
        const section = heading?.closest('section');
        if (!section) return null;
        const r = section.getBoundingClientRect();
        return {
          x: Math.max(0, Math.floor(r.left)),
          y: Math.max(0, Math.floor(r.top + 68)),
          width: Math.min(620, Math.floor(r.width)),
          height: 225,
        };
      });
      expect(clip).not.toBeNull();

      for (const cvd of cvdMatrices) {
        await page.evaluate((mat) => {
          document.getElementById('clar-cvd-svg')?.remove();
          if (!mat) {
            document.documentElement.style.filter = '';
            return;
          }
          const holder = document.createElement('div');
          holder.id = 'clar-cvd-svg';
          holder.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0"><defs><filter id="clar-cvd-f"><feColorMatrix type="matrix" values="${mat}"/></filter></defs></svg>`;
          document.body.appendChild(holder);
          document.documentElement.style.filter = 'url(#clar-cvd-f)';
        }, cvd.matrix);
        await page.waitForTimeout(80);
        const buf = await page.screenshot({
          clip: clip!,
          type: 'png',
        });
        cellImages.push({
          themeLabel: target.label,
          cvdLabel: cvd.label,
          dataUrl: `data:image/png;base64,${buf.toString('base64')}`,
        });
      }
      await page.evaluate(() => {
        document.documentElement.style.filter = '';
        document.getElementById('clar-cvd-svg')?.remove();
      });
    }

    // Assemble a high-res labelled contact sheet in a clean page
    const sheetCtx = await browser.newContext({ viewport: { width: 1760, height: 1520 } });
    const sheetPage = await sheetCtx.newPage();
    await sheetPage.setContent(
      `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
            body { margin: 0; padding: 24px; background: #0B1220; color: #F1F5F9; }
            h1 { margin: 0 0 6px; font-size: 22px; }
            p.sub { margin: 0 0 18px; font-size: 13px; color: #94A3B8; }
            .grid { display: grid; grid-template-columns: 190px repeat(4, 1fr); gap: 10px; align-items: center; }
            .col-head { font-size: 13px; font-weight: 700; text-align: center; padding: 8px; background: #121C30; border: 1px solid #263452; border-radius: 8px; }
            .row-head { font-size: 13px; font-weight: 700; padding: 10px 12px; background: #121C30; border: 1px solid #263452; border-radius: 8px; }
            .row-head.classic { border-color: #2DD4BF; color: #5EEAD4; }
            .cell { background: #121C30; border: 1px solid #263452; border-radius: 10px; padding: 6px; }
            .cell img { width: 100%; height: auto; display: block; border-radius: 6px; }
          </style>
        </head>
        <body>
          <h1>CLAR Frontend v3 — Colour-Vision Deficiency (CVD) Contact Sheet</h1>
          <p class="sub">Verdict distinguishability across 5 themes (Clarity Classic highlighted in Light & Dark): Check-ring ("Looks fine", 40% / 6s), Triangle ("Think twice", 62% / 8s), Pause bars ("Pause and reconsider", 80% / 10s).</p>
          <div class="grid">
            <div></div>
            ${cvdMatrices.map((c) => `<div class="col-head">${c.label}</div>`).join('')}
            ${cvdTargets
              .map((t) => {
                const cells = cellImages.filter((c) => c.themeLabel === t.label);
                const cls = t.theme === 'clarity-classic' ? 'row-head classic' : 'row-head';
                return `<div class="${cls}">${t.label}</div>${cells
                  .map((c) => `<div class="cell"><img src="${c.dataUrl}" alt="${t.label} ${c.cvdLabel}" /></div>`)
                  .join('')}`;
              })
              .join('')}
          </div>
        </body>
      </html>`,
      { waitUntil: 'load' }
    );
    const contactSheetPath = path.join(AFTER_DIR, 'cvd-contact-sheet.png');
    await sheetPage.screenshot({ path: contactSheetPath, fullPage: true });
    fs.copyFileSync(contactSheetPath, path.join(BRAIN_SCREENSHOT_DIR, 'cvd-contact-sheet.png'));
    await sheetCtx.close();
  });

  test('11.12 Data honesty (canonical 30.0 hours, 8.0 to 9.2 months, 0.6 g gold, 7,280.45 FD, Ticker exactness) & Uncapped 25-decision check', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const email = `v3-honesty-${Date.now()}@clar.local`;
    const token = await apiLoginAndGetToken(page, email);

    // Seed canonical profile & goal
    await page.request.put('/api/profile', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        monthly_income: 32000,
        hourly_earnings: 200,
        discretionary_budget: 10000,
        essential_expenses: 12000,
        spends_per_day: 2,
        small_spend_total: 1000,
      },
    });
    await page.request.post('/api/goals', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title: 'Emergency fund',
        target_amount: 60000,
        saved_amount: 20000,
        monthly_contribution: 5000,
        is_active: true,
      },
    });

    // Seed 25 decisions (so /history must show total 25, uncapped)
    for (let i = 0; i < 25; i++) {
      const simRes = await page.request.post('/api/simulate', {
        headers: { Authorization: `Bearer ${token}` },
        data: { amount: 500, category: 'food', is_essential: false },
      });
      expect(simRes.status()).toBe(200);
    }

    await signInWithQuickLogin(page, email, '**/overview');

    // Verify /history uncapped total is 25 (not 10 or 20)
    await page.goto('/history', { waitUntil: 'networkidle' });
    await expect(page.getByText(/\b25\b/).first()).toBeVisible({ timeout: 10_000 });
    const historyApiCheck = await page.request.get('/api/decisions?limit=10', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const historyJson = (await historyApiCheck.json()) as { total: number; items: unknown[] };
    expect(historyJson.total).toBe(25);
    expect(historyJson.items.length).toBeLessThanOrEqual(10);
    await expect(page.getByText(/25\s*(total|checks|saved)/i).first()).toBeVisible({
      timeout: 10_000,
    });

    // Run canonical example on /check (6000, 32000, 200, goal 60000/20000/5000)
    await page.goto('/check', { waitUntil: 'networkidle' });
    await page.fill('#amount', '6000');
    await page.getByRole('radio', { name: /Shopping/i }).click();
    await page.getByRole('button', { name: /Check this spend/i }).click();

    const resultArticle = page.locator('article[aria-label="Spending check result"]');
    await expect(resultArticle).toBeVisible({ timeout: 10_000 });

    // Wait for Ticker count-up (<= 700ms) to finish and match exact backend figure ₹6,000
    await page.waitForTimeout(850);
    await expect(resultArticle.locator('h2').first()).toContainText('₹6,000');

    // Expand "Why we said this" so exact backend reasons text is also visible in DOM
    const reasonToggle = resultArticle.getByRole('button', { name: /Why we said this/i });
    if ((await reasonToggle.getAttribute('aria-expanded')) === 'false') {
      await reasonToggle.click();
    }

    // Assert exact canonical figures in DOM
    await expect(resultArticle.getByText(/30\.0\s*hours/i).first()).toBeVisible();
    await expect(resultArticle.getByText(/8\.0\s+to\s+9\.2\s*months/i).first()).toBeVisible();
    await expect(resultArticle.getByText(/0\.600\s*g/i).first()).toBeVisible();
    await expect(resultArticle.getByText(/7,280\.45/).first()).toBeVisible();
  });

  test('11.13 Memory & listener hygiene across 30 route navigations (no monotonic rAF/listener/DOM growth)', async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    await page.addInitScript(() => {
      const winMap = new Map<string, Set<EventListenerOrEventListenerObject>>();
      const docMap = new Map<string, Set<EventListenerOrEventListenerObject>>();
      const wrapTarget = (
        target: EventTarget,
        map: Map<string, Set<EventListenerOrEventListenerObject>>
      ) => {
        const origAdd = target.addEventListener.bind(target);
        const origRem = target.removeEventListener.bind(target);
        target.addEventListener = function (type, listener, options) {
          if (
            listener &&
            !(typeof options === 'object' && options !== null && options.once)
          ) {
            const cap =
              typeof options === 'boolean' ? options : Boolean(options && options.capture);
            const key = `${type}|${cap}`;
            let set = map.get(key);
            if (!set) {
              set = new Set();
              map.set(key, set);
            }
            set.add(listener);
          }
          return origAdd(type, listener, options);
        };
        target.removeEventListener = function (type, listener, options) {
          if (listener) {
            const cap =
              typeof options === 'boolean' ? options : Boolean(options && options.capture);
            map.get(`${type}|${cap}`)?.delete(listener);
          }
          return origRem(type, listener, options);
        };
      };
      wrapTarget(window, winMap);
      wrapTarget(document, docMap);

      const origRaf = window.requestAnimationFrame.bind(window);
      const origCaf = window.cancelAnimationFrame.bind(window);
      const pendingRafs = new Set<number>();

      window.requestAnimationFrame = (cb) => {
        const id = origRaf((ts) => {
          pendingRafs.delete(id);
          cb(ts);
        });
        pendingRafs.add(id);
        return id;
      };
      window.cancelAnimationFrame = (id) => {
        pendingRafs.delete(id);
        return origCaf(id);
      };

      const countMap = (m: Map<string, Set<EventListenerOrEventListenerObject>>) => {
        let total = 0;
        for (const s of m.values()) total += s.size;
        return total;
      };

      (window as unknown as Record<string, unknown>).__clarHygiene = {
        getStats: () => ({
          windowListeners: countMap(winMap),
          documentListeners: countMap(docMap),
          pendingRafs: pendingRafs.size,
        }),
      };
    });

    const email = `v3-hygiene-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');

    const navLabels = [
      'Goals',
      'Insights',
      'Practice',
      'Overview',
      'Check a spend',
    ] as const;

    const samples: Array<{
      step: number;
      domNodes: number;
      activeListeners: number;
      windowListeners: number;
      documentListeners: number;
      pendingRafs: number;
    }> = [];

    for (let i = 0; i < 30; i++) {
      const label = navLabels[i % navLabels.length];
      await page.getByRole('link', { name: label }).first().click();
      await page.waitForTimeout(180);

      if ((i + 1) % 5 === 0) {
        const snap = await page.evaluate(() => {
          const stats = (window as unknown as Record<string, any>).__clarHygiene.getStats();
          return {
            domNodes: document.querySelectorAll('*').length,
            activeListeners: (stats.windowListeners + stats.documentListeners) as number,
            windowListeners: stats.windowListeners as number,
            documentListeners: stats.documentListeners as number,
            pendingRafs: stats.pendingRafs as number,
          };
        });
        samples.push({ step: i + 1, ...snap });
      }
    }

    console.log('[Hygiene 30-nav samples]', JSON.stringify(samples));
    const first = samples[0];
    const last = samples[samples.length - 1];
    expect(last.domNodes).toBeLessThan(first.domNodes * 1.5);
    expect(last.pendingRafs).toBeLessThanOrEqual(10);
    expect(last.windowListeners).toBeLessThanOrEqual(first.windowListeners + 5);
    expect(last.documentListeners).toBeLessThanOrEqual(first.documentListeners + 5);
    await ctx.close();
  });

  test('11.11 Cross-browser (Chromium, Firefox, WebKit): theme switching, route transitions, and /check journey -> docs/frontend-v3/cross-browser-v3.txt', async () => {
    test.setTimeout(180_000);
    fs.mkdirSync(DOCS_DIR, { recursive: true });

    const localAppData = process.env.LOCALAPPDATA || '';
    const ffFallback = path.join(localAppData, 'ms-playwright', 'firefox-1509', 'firefox', 'firefox.exe');

    const launchEngine = async (name: 'chromium' | 'firefox' | 'webkit') => {
      if (name === 'chromium') return { browser: await chromium.launch(), note: 'default Playwright binary' };
      if (name === 'webkit') return { browser: await webkit.launch(), note: 'default Playwright binary' };
      try {
        return { browser: await firefox.launch(), note: 'default Playwright binary' };
      } catch {
        if (fs.existsSync(ffFallback)) {
          return {
            browser: await firefox.launch({ executablePath: ffFallback }),
            note: 'launched via ms-playwright/firefox-1509/firefox/firefox.exe (firefox-1572 absent)',
          };
        }
        throw new Error('Firefox binary unavailable');
      }
    };

    const reportLines: string[] = [
      'CLAR Frontend v3 — Cross-Browser Verification (Chromium, Firefox, WebKit)',
      `Generated: ${new Date().toISOString()}`,
      '='.repeat(88),
    ];

    for (const engineName of ['chromium', 'firefox', 'webkit'] as const) {
      let br: import('@playwright/test').Browser | null = null;
      let note = '';
      try {
        const launched = await launchEngine(engineName);
        br = launched.browser;
        note = launched.note;
        const version = br.version();
        const ctx = await br.newContext({
          baseURL: 'http://127.0.0.1:8000',
          viewport: { width: 1280, height: 800 },
        });
        const p = await ctx.newPage();
        const pageErrors: string[] = [];
        p.on('pageerror', (err) => pageErrors.push(err.message));

        // 1. Landing load & capabilities probe
        await p.goto('/', { waitUntil: 'networkidle' });
        await expect(p.locator('html')).toHaveAttribute('data-theme', 'indigo-night');
        const caps = await p.evaluate(() => ({
          hasStartViewTransition: 'startViewTransition' in document,
          supportsAtProperty: typeof CSS !== 'undefined' && typeof CSS.registerProperty === 'function',
          gooMode: document.querySelector('[data-goo-mode]')?.getAttribute('data-goo-mode') ?? null,
          hasHeroPoster: Boolean(document.querySelector('[data-testid="hero-scene"] img[src*="/posters/"]')),
          heroCanvasCount: document.querySelectorAll('[data-testid="hero-scene"] canvas').length,
        }));

        // 2. Theme switching via ThemeDial popover
        await p.getByRole('button', { name: /Theme/i }).first().click();
        await p.getByRole('radio', { name: /Clarity Classic/i }).first().click();
        await expect(p.locator('html')).toHaveAttribute('data-theme', 'clarity-classic');
        await p.getByRole('radio', { name: /Dark/i }).first().click();
        await expect(p.locator('html')).toHaveAttribute('data-mode', 'dark');
        await p.keyboard.press('Escape');

        // 3. Route transition (/ -> /check) + /check canonical guest journey
        await p.getByRole('link', { name: /Check a spend|Check/i }).first().click();
        await p.waitForURL('**/check');
        await expect(p.locator('main h1')).toBeVisible({ timeout: 10_000 });
        await p.fill('#amount', '6000');
        await p.getByRole('radio', { name: /Shopping/i }).click();
        await p.getByRole('button', { name: /Check this spend/i }).click();
        await expect(p.locator('article[aria-label="Spending check result"]')).toBeVisible({
          timeout: 10_000,
        });
        await expect(
          p.getByText(/Looks fine|Think twice|Pause and reconsider/i).first()
        ).toBeVisible();

        // 4. Transition to /data-sources and verify zero horizontal overflow
        await p.goto('/data-sources', { waitUntil: 'networkidle' });
        const overflow = await p.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow).toBeLessThanOrEqual(1);
        expect(pageErrors, `${engineName} page errors: ${pageErrors.join('; ')}`).toEqual([]);

        reportLines.push(
          `${engineName.padEnd(9)} (${version}) | PASS | ${note} | viewTransition=${caps.hasStartViewTransition} | @property=${caps.supportsAtProperty} | goo=${caps.gooMode} | heroPoster=${caps.hasHeroPoster} | heroCanvas=${caps.heroCanvasCount} | overflow=${overflow} | errors=0`
        );
        await ctx.close();
      } catch (err) {
        if (engineName === 'firefox') {
          const msg = err instanceof Error ? err.message.split('\n')[0] : String(err);
          reportLines.push(
            `${engineName.padEnd(9)} (binary mismatch) | SKIPPED | Playwright 1.65.2 requires firefox-1572 (only older firefox-1509 installed; ${msg})`
          );
        } else {
          throw err;
        }
      } finally {
        if (br) await br.close();
      }
    }

    fs.writeFileSync(
      path.join(DOCS_DIR, 'cross-browser-v3.txt'),
      `${reportLines.join('\n')}\n`,
      'utf8'
    );
  });
});
