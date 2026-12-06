import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { apiLoginAndGetToken, ALL_CATEGORIES } from '../a4_helpers';

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const BEFORE_DIR = path.join(REPO_ROOT, 'artifacts', 'visual', 'before');
const AFTER_DIR = path.join(REPO_ROOT, 'artifacts', 'visual', 'after');
const INDEX_HTML = path.join(REPO_ROOT, 'artifacts', 'visual', 'index.html');
const JOURNEYS_JSON = path.join(REPO_ROOT, 'artifacts', 'ux', 'journeys.json');

const WIDTHS = [390, 768, 1440] as const;
const MODES = ['light', 'dark'] as const;

async function setMode(page: Page, mode: 'light' | 'dark') {
  await page.evaluate((m) => {
    localStorage.setItem('theme', m);
    localStorage.setItem('clar_palette', 'indigo-night');
    document.documentElement.dataset.palette = 'indigo-night';
    document.documentElement.classList.toggle('dark', m === 'dark');
  }, mode);
  await page.waitForTimeout(160);
}

async function capture(page: Page, name: string, width: number, mode: 'light' | 'dark') {
  await page.setViewportSize({ width, height: 900 });
  await setMode(page, mode);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const file = path.join(AFTER_DIR, `${name}-${width}-${mode}.png`);
  await page.screenshot({ path: file, fullPage: true });
}

test('Capture Midnight Clarity After gallery, visual comparison HTML, and UX journeys JSON', async ({
  page,
}) => {
  test.setTimeout(180_000);
  fs.mkdirSync(AFTER_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(JOURNEYS_JSON), { recursive: true });

  const tStart = Date.now();
  const journeyMetrics: Record<string, unknown> = {
    captured_at: new Date().toISOString(),
    routes_captured: [],
    journeys: {},
  };

  // 1. Public routes
  const publicRoutes: Array<{ name: string; route: string }> = [
    { name: 'landing', route: '/' },
    { name: 'login', route: '/login' },
    { name: 'data-sources', route: '/data-sources' },
    { name: 'not-found', route: '/does-not-exist-404' },
  ];

  for (const item of publicRoutes) {
    await page.goto(item.route, { waitUntil: 'networkidle' });
    for (const width of WIDTHS) {
      for (const mode of MODES) {
        await capture(page, item.name, width, mode);
      }
    }
    (journeyMetrics.routes_captured as string[]).push(item.route);
  }

  // 2. Empty signed-in user (overview-empty, goals-empty, onboarding)
  const emptyEmail = `after-empty-${Date.now()}@clar.local`;
  const emptyToken = await apiLoginAndGetToken(page, emptyEmail, 'ClarTestPassword!123', 'Empty User');
  await page.goto('/');
  await page.evaluate((tok) => localStorage.setItem('clar_token', tok), emptyToken);

  for (const [name, route] of [
    ['overview-empty', '/overview'],
    ['goals-empty', '/goals'],
    ['onboarding', '/onboarding'],
  ] as const) {
    await page.goto(route, { waitUntil: 'networkidle' });
    for (const mode of MODES) {
      if (name === 'onboarding') {
        for (const w of WIDTHS) await capture(page, name, w, mode);
      } else {
        await capture(page, name, 1440, mode);
      }
    }
  }

  // 3. Seeded user with 26 decisions + active goal for rich populated UI
  const richEmail = `after-rich-${Date.now()}@clar.local`;
  const richToken = await apiLoginAndGetToken(page, richEmail, 'ClarTestPassword!123', 'Seeded User');

  // Seed profile & goal & 26 spends directly via API
  await page.request.put('/api/profile', {
    headers: { Authorization: `Bearer ${richToken}` },
    data: {
      monthly_income: 75000,
      hourly_earnings: 450,
      discretionary_budget: 24000,
      essential_expenses: 30000,
      spends_per_day: 2,
      small_spend_total: 1800,
      persona: 'senior',
    },
  });

  await page.request.post('/api/goals', {
    headers: { Authorization: `Bearer ${richToken}` },
    data: {
      title: 'Emergency cushion',
      target_amount: 150000,
      saved_amount: 68000,
      monthly_contribution: 12000,
      is_active: true,
    },
  });

  const tSeedStart = Date.now();
  for (let i = 0; i < 26; i++) {
    const cat = ALL_CATEGORIES[i % ALL_CATEGORIES.length];
    const res = await page.request.post('/api/simulate', {
      headers: { Authorization: `Bearer ${richToken}` },
      data: {
        amount: 750 + (i % 6) * 1100,
        category: cat,
        is_essential: cat === 'rent' || cat === 'groceries' || cat === 'utilities',
      },
    });
    const sim = await res.json();
    if (sim.decision_id) {
      const outcome = i % 3 === 0 ? 'skipped' : i % 3 === 1 ? 'delayed' : 'purchased';
      await page.request.post(`/api/decisions/${sim.decision_id}/outcome`, {
        headers: { Authorization: `Bearer ${richToken}` },
        data: { outcome },
      });
    }
  }
  const seedMs = Date.now() - tSeedStart;

  await page.goto('/');
  await page.evaluate((tok) => localStorage.setItem('clar_token', tok), richToken);

  const authRoutes: Array<{ name: string; route: string }> = [
    { name: 'overview', route: '/overview' },
    { name: 'goals', route: '/goals' },
    { name: 'history', route: '/history' },
    { name: 'insights', route: '/insights' },
    { name: 'sandbox', route: '/sandbox' },
    { name: 'settings', route: '/settings' },
    { name: 'check', route: '/check' },
  ];

  for (const item of authRoutes) {
    await page.goto(item.route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    for (const width of WIDTHS) {
      for (const mode of MODES) {
        await capture(page, item.name, width, mode);
      }
    }
    (journeyMetrics.routes_captured as string[]).push(item.route);
  }

  // 4. Check Result capture (submit ₹4.5k via shorthand)
  await page.goto('/check', { waitUntil: 'networkidle' });
  const tCheckStart = Date.now();
  await page.fill('#amount', '4.5k');
  await expect(page.getByText(/= ₹4,500/)).toBeVisible();
  await page.getByRole('button', { name: /Check this spend/i }).click();
  await expect(
    page.getByText(/Looks fine|Think twice|Pause and reconsider/i).first()
  ).toBeVisible();
  const checkMs = Date.now() - tCheckStart;

  for (const width of [390, 1440] as const) {
    for (const mode of MODES) {
      await capture(page, 'check-result', width, mode);
    }
  }

  journeyMetrics.journeys = {
    seed_26_decisions_ms: seedMs,
    first_shorthand_check_ms: checkMs,
    total_capture_ms: Date.now() - tStart,
  };
  fs.writeFileSync(JOURNEYS_JSON, JSON.stringify(journeyMetrics, null, 2), 'utf8');

  // 5. Generate side-by-side HTML comparison index.html
  const beforeFiles = fs.existsSync(BEFORE_DIR)
    ? fs.readdirSync(BEFORE_DIR).filter((f) => f.endsWith('.png')).sort()
    : [];
  const afterFiles = fs.readdirSync(AFTER_DIR).filter((f) => f.endsWith('.png')).sort();
  const allNames = Array.from(new Set([...beforeFiles, ...afterFiles])).sort();

  const rowsHtml = allNames
    .map((filename) => {
      const hasBefore = beforeFiles.includes(filename);
      const hasAfter = afterFiles.includes(filename);
      return `
      <div class="pair">
        <div class="pair-head">${filename}</div>
        <div class="cols">
          <figure>
            <figcaption>Before</figcaption>
            ${hasBefore ? `<img src="before/${filename}" loading="lazy" alt="Before ${filename}" />` : '<div class="missing">Not captured</div>'}
          </figure>
          <figure>
            <figcaption>After (Midnight Clarity)</figcaption>
            ${hasAfter ? `<img src="after/${filename}" loading="lazy" alt="After ${filename}" />` : '<div class="missing">Not captured</div>'}
          </figure>
        </div>
      </div>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>CLAR Before vs After Visual Verification Sheet</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #090D16; color: #F1F5FF; margin: 0; padding: 24px; }
  h1 { font-size: 24px; margin: 0 0 8px; }
  p.meta { color: #94A3C8; margin: 0 0 24px; }
  .pair { border: 1px solid rgba(148,163,200,0.2); border-radius: 16px; padding: 16px; margin-bottom: 20px; background: #0F1629; }
  .pair-head { font-weight: 600; margin-bottom: 12px; color: #E2E8F0; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  figure { margin: 0; }
  figcaption { font-size: 12px; color: #94A3C8; margin-bottom: 6px; }
  img { width: 100%; height: auto; border-radius: 10px; border: 1px solid rgba(148,163,200,0.18); display: block; }
  .missing { padding: 32px; border: 1px dashed rgba(148,163,200,0.3); border-radius: 10px; text-align: center; color: #64748B; }
</style>
</head>
<body>
  <h1>CLAR Visual Verification Contact Sheet (${allNames.length} frames)</h1>
  <p class="meta">Generated ${new Date().toISOString()} | Before: ${beforeFiles.length} frames | After: ${afterFiles.length} frames</p>
  ${rowsHtml}
</body>
</html>`;

  fs.writeFileSync(INDEX_HTML, html, 'utf8');
  expect(afterFiles.length).toBeGreaterThanOrEqual(70);
});
