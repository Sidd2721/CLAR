import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const AFTER_DIR = path.join(ROOT, 'docs', 'frontend-v3', 'after');
const VIDEOS_DIR = path.join(ROOT, 'docs', 'frontend-v3', 'videos');
const BASE_URL = 'http://127.0.0.1:8000';

fs.mkdirSync(AFTER_DIR, { recursive: true });
fs.mkdirSync(VIDEOS_DIR, { recursive: true });

const THEMES = ['indigo-night', 'ocean-ink', 'violet-dusk', 'graphite-ice', 'clarity-classic'];
const MODES = ['light', 'dark'];
const WIDTHS = [320, 768, 1280];
const ROUTES = [
  { path: '/', slug: 'landing' },
  { path: '/login', slug: 'login' },
  { path: '/onboarding', slug: 'onboarding' },
  { path: '/check', slug: 'check' },
  { path: '/overview', slug: 'overview' },
  { path: '/goals', slug: 'goals' },
  { path: '/history', slug: 'history' },
  { path: '/insights', slug: 'insights' },
  { path: '/sandbox', slug: 'sandbox' },
  { path: '/settings', slug: 'settings' },
  { path: '/data-sources', slug: 'data-sources' },
  { path: '/design-system', slug: 'design-system' },
];

async function seedUser(request) {
  const email = `gate8-${Date.now()}@clar.test`;
  const regRes = await request.post(`${BASE_URL}/api/auth/register`, {
    data: { email, password: 'password123', name: 'Gate Eight' },
  });
  const regData = await regRes.json();
  const token = regData.token;
  await request.put(`${BASE_URL}/api/profile`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      monthly_income: 32000,
      hourly_earnings: 200,
      discretionary_budget: 15000,
      essential_expenses: 12000,
    },
  });
  await request.post(`${BASE_URL}/api/goals`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      title: 'Emergency Fund',
      target_amount: 60000,
      saved_amount: 20000,
      monthly_contribution: 5000,
      is_active: true,
    },
  });
  await request.post(`${BASE_URL}/api/simulate`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { amount: 6000, category: 'shopping', is_essential: false },
  });
  return token;
}

async function applyTheme(context, page, theme, mode, fx = 'full') {
  await context.addCookies([
    { name: 'clar_theme', value: theme, url: BASE_URL },
    { name: 'clar_mode', value: mode, url: BASE_URL },
    { name: 'clar_fx', value: fx, url: BASE_URL },
  ]);
  await page.emulateMedia({ colorScheme: mode });
  await page.evaluate(
    ({ t, m, f }) => {
      localStorage.setItem('clar_theme', t);
      localStorage.setItem('clar_palette', t);
      localStorage.setItem('clar_mode', m);
      localStorage.setItem('theme', m);
      localStorage.setItem('clar_fx', f);
      const root = document.documentElement;
      root.dataset.theme = t;
      root.dataset.palette = t;
      root.dataset.mode = m;
      root.style.colorScheme = m;
      root.classList.toggle('dark', m === 'dark');
    },
    { t: theme, m: mode, f: fx }
  );
}

async function runCanonicalCheck(page) {
  await page.goto(`${BASE_URL}/check`, { waitUntil: 'networkidle' });
  await page.fill('#amount', '6000');
  const shopping = page.getByRole('radio', { name: /Shopping/i });
  if (await shopping.count()) await shopping.first().click();
  await page.getByRole('button', { name: /Check this spend/i }).click();
  const resultArticle = page.locator('article[aria-label="Spending check result"]');
  await resultArticle.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(950);
}

async function sampleFrames(page, durationMs = 2500) {
  return page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const deltas = [];
        let last = performance.now();
        const start = last;
        function tick(now) {
          deltas.push(now - last);
          last = now;
          if (now - start < ms) {
            requestAnimationFrame(tick);
          } else {
            const sorted = [...deltas].sort((a, b) => a - b);
            const p50 = sorted[Math.floor(sorted.length * 0.5)] ?? 0;
            const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
            const max = sorted[sorted.length - 1] ?? 0;
            const avg = deltas.reduce((s, v) => s + v, 0) / Math.max(1, deltas.length);
            resolve({
              frames: deltas.length,
              avgMs: Number(avg.toFixed(2)),
              p50Ms: Number(p50.toFixed(2)),
              p95Ms: Number(p95.toFixed(2)),
              maxMs: Number(max.toFixed(2)),
              avgFps: Number((1000 / Math.max(1, avg)).toFixed(1)),
            });
          }
        }
        requestAnimationFrame(tick);
      }),
    durationMs
  );
}

async function recordVideo(browser, name, fx, token, actionFn) {
  const tmpDir = path.join(VIDEOS_DIR, `_tmp_${name}`);
  fs.mkdirSync(tmpDir, { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: tmpDir, size: { width: 1280, height: 800 } },
  });
  await ctx.addCookies([
    { name: 'clar_theme', value: 'indigo-night', url: BASE_URL },
    { name: 'clar_mode', value: 'light', url: BASE_URL },
    { name: 'clar_fx', value: fx, url: BASE_URL },
  ]);
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ t, f }) => {
      localStorage.setItem('clar_token', t);
      localStorage.setItem('clar_fx', f);
    },
    { t: token, f: fx }
  );
  await actionFn(page);
  const video = page.video();
  await ctx.close();
  if (video) {
    const src = await video.path();
    const dest = path.join(VIDEOS_DIR, `${name}.webm`);
    fs.copyFileSync(src, dest);
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log(`VIDEO_OK: ${name}.webm`);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const token = await seedUser(page.request);

    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((t) => localStorage.setItem('clar_token', t), token);

    // 1. All routes x 320, 768, 1280 x light & dark in indigo-night
    const gallerySummary = [];
    for (const mode of MODES) {
      for (const w of WIDTHS) {
        await page.setViewportSize({ width: w, height: 800 });
        for (const r of ROUTES) {
          await applyTheme(ctx, page, 'indigo-night', mode, 'full');
          await page.goto(`${BASE_URL}${r.path}`, { waitUntil: 'networkidle' });
          await applyTheme(ctx, page, 'indigo-night', mode, 'full');
          await page.waitForTimeout(220);
          const overflow = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
          }));
          const fname = `${r.slug}-${w}-${mode}.png`;
          await page.screenshot({ path: path.join(AFTER_DIR, fname), fullPage: false });
          gallerySummary.push({
            route: r.path,
            width: w,
            mode,
            file: `docs/frontend-v3/after/${fname}`,
            overflow: overflow.scrollWidth > overflow.clientWidth + 1,
            scrollWidth: overflow.scrollWidth,
            clientWidth: overflow.clientWidth,
          });
        }
      }
    }
    fs.writeFileSync(path.join(AFTER_DIR, 'gallery-summary.json'), JSON.stringify(gallerySummary, null, 2));
    console.log(`ROUTE_SCREENSHOTS_DONE: ${gallerySummary.length}`);

    // 2. 10-combination theme gallery (5 themes x 2 modes) of /design-system, /check (canonical), and /
    await page.setViewportSize({ width: 1280, height: 800 });
    const themeGallery = [];
    for (const theme of THEMES) {
      for (const mode of MODES) {
        await applyTheme(ctx, page, theme, mode, 'full');

        // /design-system
        await page.goto(`${BASE_URL}/design-system`, { waitUntil: 'networkidle' });
        await applyTheme(ctx, page, theme, mode, 'full');
        await page.waitForTimeout(200);
        const dsFile = `gallery-design-system-${theme}-${mode}.png`;
        await page.screenshot({ path: path.join(AFTER_DIR, dsFile), fullPage: false });

        // / landing hero
        await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
        await applyTheme(ctx, page, theme, mode, 'full');
        await page.waitForTimeout(300);
        const landFile = `gallery-landing-${theme}-${mode}.png`;
        await page.screenshot({ path: path.join(AFTER_DIR, landFile), fullPage: false });

        // /check canonical result
        await runCanonicalCheck(page);
        await applyTheme(ctx, page, theme, mode, 'full');
        await page.waitForTimeout(200);
        const checkFile = `gallery-check-${theme}-${mode}.png`;
        await page.screenshot({ path: path.join(AFTER_DIR, checkFile), fullPage: false });

        themeGallery.push({
          theme,
          mode,
          designSystem: `docs/frontend-v3/after/${dsFile}`,
          landing: `docs/frontend-v3/after/${landFile}`,
          check: `docs/frontend-v3/after/${checkFile}`,
        });
      }
    }
    fs.writeFileSync(path.join(AFTER_DIR, 'theme-gallery.json'), JSON.stringify(themeGallery, null, 2));
    console.log(`THEME_GALLERY_DONE: ${themeGallery.length * 3}`);

    // 3. Performance Measurements (Section 9.2): Desktop full + Mobile lite (4x CPU throttle)
    const frameMetrics = {
      machine: `${process.platform}/${process.arch} Node ${process.version}`,
      desktopFull: {},
      mobileLite: {},
    };

    // Desktop full
    await page.setViewportSize({ width: 1280, height: 800 });
    await applyTheme(ctx, page, 'indigo-night', 'light', 'full');
    await page.goto(`${BASE_URL}/design-system`, { waitUntil: 'networkidle' });
    const cdpDesktop = await ctx.newCDPSession(page);
    await cdpDesktop.send('Tracing.start', { categories: 'devtools.timeline' });
    frameMetrics.desktopFull.designSystem = await sampleFrames(page, 2500);
    await cdpDesktop.send('Tracing.end');

    await page.goto(`${BASE_URL}/check`, { waitUntil: 'networkidle' });
    await page.fill('#amount', '6000');
    const cdpCheck = await ctx.newCDPSession(page);
    await cdpCheck.send('Tracing.start', { categories: 'devtools.timeline' });
    await page.getByRole('button', { name: /Check this spend/i }).click();
    frameMetrics.desktopFull.check = await sampleFrames(page, 2500);
    await cdpCheck.send('Tracing.end');

    // Mobile lite (390x844, 4x CPU throttle)
    await page.setViewportSize({ width: 390, height: 844 });
    await applyTheme(ctx, page, 'indigo-night', 'light', 'lite');
    const cdpMobile = await ctx.newCDPSession(page);
    await cdpMobile.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(`${BASE_URL}/design-system`, { waitUntil: 'networkidle' });
    frameMetrics.mobileLite.designSystem = await sampleFrames(page, 2500);

    await page.goto(`${BASE_URL}/check`, { waitUntil: 'networkidle' });
    await page.fill('#amount', '6000');
    await page.getByRole('button', { name: /Check this spend/i }).click();
    frameMetrics.mobileLite.check = await sampleFrames(page, 2500);
    await cdpMobile.send('Emulation.setCPUThrottlingRate', { rate: 1 });

    fs.writeFileSync(path.join(AFTER_DIR, 'frame-metrics.json'), JSON.stringify(frameMetrics, null, 2));
    console.log('FRAME_METRICS_DONE', JSON.stringify(frameMetrics));
    await ctx.close();

    // 4. Videos (Tier full & Tier lite + ThemeDial reveal)
    for (const fx of ['full', 'lite']) {
      await recordVideo(browser, `landing-${fx}`, fx, token, async (p) => {
        await p.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
        await p.waitForTimeout(500);
        const amt = p.locator('input[type="number"], input[inputmode="decimal"], #amount').first();
        if (await amt.count()) {
          await amt.fill('6000');
          const btn = p.getByRole('button', { name: /Check|Simulate/i }).first();
          if (await btn.count()) await btn.click();
        }
        await p.waitForTimeout(2200);
      });

      await recordVideo(browser, `check-${fx}`, fx, token, async (p) => {
        await p.goto(`${BASE_URL}/check`, { waitUntil: 'networkidle' });
        await p.waitForTimeout(400);
        await p.fill('#amount', '6000');
        const shopping = p.getByRole('radio', { name: /Shopping/i });
        if (await shopping.count()) await shopping.first().click();
        await p.getByRole('button', { name: /Check this spend/i }).click();
        await p.waitForTimeout(2500);
      });

      await recordVideo(browser, `insights-${fx}`, fx, token, async (p) => {
        await p.goto(`${BASE_URL}/insights`, { waitUntil: 'networkidle' });
        await p.waitForTimeout(600);
        const prevBtn = p.getByRole('button', { name: /Previous|Prev/i }).first();
        if (await prevBtn.count()) await prevBtn.click();
        await p.waitForTimeout(1800);
      });

      await recordVideo(browser, `goals-${fx}`, fx, token, async (p) => {
        await p.goto(`${BASE_URL}/goals`, { waitUntil: 'networkidle' });
        await p.waitForTimeout(600);
        const slider = p.locator('input[type="range"], [role="slider"]').first();
        if (await slider.count()) {
          await slider.focus();
          await p.keyboard.press('ArrowRight');
          await p.keyboard.press('ArrowRight');
        }
        await p.waitForTimeout(1800);
      });
    }

    await recordVideo(browser, 'theme-dial-reveal', 'full', token, async (p) => {
      await p.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle' });
      await p.waitForTimeout(500);
      const oceanBtn = p.getByRole('radio', { name: /Ocean Ink/i }).first();
      if (await oceanBtn.count()) {
        await oceanBtn.click();
        await p.waitForTimeout(1000);
      }
      const darkBtn = p.getByRole('radio', { name: /Dark/i }).first();
      if (await darkBtn.count()) {
        await darkBtn.click();
        await p.waitForTimeout(1200);
      }
    });
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
