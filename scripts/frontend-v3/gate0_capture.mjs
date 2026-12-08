import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const FRONTEND_DIR = path.join(ROOT, 'frontend');
const OUT_DIR = path.join(ROOT, 'docs', 'frontend-v3', 'before');
fs.mkdirSync(OUT_DIR, { recursive: true });

const PYTHON = path.join(ROOT, '.venv', 'Scripts', 'python.exe');
const BACKEND_PORT = '8001';
const FRONTEND_PORT = '3001';
const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`;
const FRONTEND_URL = `http://127.0.0.1:${FRONTEND_PORT}`;

async function waitForUrl(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function run() {
  const backendProc = spawn(PYTHON, ['e2e/test_backend_server.py'], {
    cwd: FRONTEND_DIR,
    env: {
      ...process.env,
      E2E_BACKEND_HOST: '127.0.0.1',
      E2E_BACKEND_PORT: BACKEND_PORT,
      JWT_SECRET_KEY: 'test-secret-key-for-e2e-only',
      APP_ENV: 'development',
    },
    stdio: 'pipe',
  });

  const nextBin = path.join(FRONTEND_DIR, 'node_modules', 'next', 'dist', 'bin', 'next');
  const frontendProc = spawn(process.execPath, [nextBin, 'start', '-p', FRONTEND_PORT, '-H', '127.0.0.1'], {
    cwd: FRONTEND_DIR,
    env: {
      ...process.env,
      BACKEND_URL,
      JWT_SECRET_KEY: 'test-secret-key-for-e2e-only',
      NEXT_PUBLIC_APP_ENV: 'development',
    },
    stdio: 'pipe',
  });

  const cleanup = () => {
    try { backendProc.kill(); } catch {}
    try { frontendProc.kill(); } catch {}
  };

  try {
    await waitForUrl(`${BACKEND_URL}/health`);
    await waitForUrl(`${FRONTEND_URL}/`);

    // Gate 0a: Inspect GET / on both raw FastAPI backend and Next.js frontend
    const rawBackendRes = await fetch(`${BACKEND_URL}/`);
    const rawBackendHtml = await rawBackendRes.text();
    const nextRootRes = await fetch(`${FRONTEND_URL}/`);
    const nextRootHtml = await nextRootRes.text();

    const browser = await chromium.launch({ headless: true });
    try {
      // Screenshot raw backend GET /
      const rawPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await rawPage.goto(`${BACKEND_URL}/`, { waitUntil: 'networkidle' });
      const rawMarkers = await rawPage.evaluate(() => ({
        title: document.title,
        h1: document.querySelector('h1')?.textContent?.trim() ?? null,
        bodyLen: document.body.innerText.length,
        hasV1SingleFileMarker: document.documentElement.outerHTML.includes('Think Before You Spend') && !document.documentElement.outerHTML.includes('__next_f'),
      }));
      await rawPage.screenshot({ path: path.join(OUT_DIR, 'gate0a-raw-backend-root-1280.png'), fullPage: false });
      await rawPage.close();

      // Screenshot Next.js GET /
      const nextPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await nextPage.goto(`${FRONTEND_URL}/`, { waitUntil: 'networkidle' });
      const nextMarkers = await nextPage.evaluate(() => ({
        title: document.title,
        h1: document.querySelector('h1')?.textContent?.trim() ?? null,
        dataPalette: document.documentElement.dataset.palette ?? null,
        hasNextMarkers: Boolean(document.getElementById('__next_f') || document.documentElement.outerHTML.includes('__next_f')),
      }));
      await nextPage.screenshot({ path: path.join(OUT_DIR, 'gate0a-nextjs-root-1280.png'), fullPage: false });
      await nextPage.close();

      fs.writeFileSync(
        path.join(OUT_DIR, 'gate0a-root-comparison.json'),
        JSON.stringify(
          {
            rawBackend: {
              url: `${BACKEND_URL}/`,
              status: rawBackendRes.status,
              bytes: rawBackendHtml.length,
              markers: rawMarkers,
              handler: 'backend/main.py:serve_frontend -> frontend/index.html',
            },
            nextFrontend: {
              url: `${FRONTEND_URL}/`,
              status: nextRootRes.status,
              bytes: nextRootHtml.length,
              markers: nextMarkers,
              handler: 'frontend/app/page.tsx (and scripts/start_clar.py proxies /api/* to FastAPI)',
            },
          },
          null,
          2
        )
      );

      // Gate 0e: Before-gallery across all UI routes x 320, 768, 1280 x light & dark
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();

      // Register a fresh test user & seed canonical data for meaningful before screenshots
      const regRes = await page.request.post(`${FRONTEND_URL}/api/auth/register`, {
        data: { email: `gate0-${Date.now()}@clar.test`, password: 'password123', name: 'Gate Zero' },
      });
      const regData = await regRes.json();
      const token = regData.token;
      await page.request.put(`${FRONTEND_URL}/api/profile`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { monthly_income: 32000, hourly_earnings: 200, discretionary_budget: 15000, essential_expenses: 12000 },
      });
      await page.request.post(`${FRONTEND_URL}/api/goals`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { title: 'Emergency Fund', target_amount: 60000, saved_amount: 20000, monthly_contribution: 5000, is_active: true },
      });
      await page.request.post(`${FRONTEND_URL}/api/simulate`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { amount: 6000, category: 'shopping', is_essential: false },
      });

      await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'domcontentloaded' });
      await page.evaluate((t) => localStorage.setItem('clar_token', t), token);

      const routes = [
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
      const widths = [320, 768, 1280];
      const modes = ['light', 'dark'];
      const gallerySummary = [];

      for (const mode of modes) {
        for (const w of widths) {
          await page.setViewportSize({ width: w, height: 800 });
          for (const r of routes) {
            await page.emulateMedia({ colorScheme: mode });
            await page.goto(`${FRONTEND_URL}${r.path}`, { waitUntil: 'networkidle' });
            await page.evaluate((m) => {
              localStorage.setItem('theme', m);
              document.documentElement.classList.toggle('dark', m === 'dark');
              document.documentElement.style.colorScheme = m;
            }, mode);
            await page.waitForTimeout(180);
            const overflow = await page.evaluate(() => ({
              scrollWidth: document.documentElement.scrollWidth,
              clientWidth: document.documentElement.clientWidth,
            }));
            const fname = `${r.slug}-${w}-${mode}.png`;
            await page.screenshot({ path: path.join(OUT_DIR, fname), fullPage: false });
            gallerySummary.push({
              route: r.path,
              width: w,
              mode,
              file: `docs/frontend-v3/before/${fname}`,
              overflow: overflow.scrollWidth > overflow.clientWidth + 1,
              scrollWidth: overflow.scrollWidth,
              clientWidth: overflow.clientWidth,
            });
          }
        }
      }

      fs.writeFileSync(path.join(OUT_DIR, 'gallery-summary.json'), JSON.stringify(gallerySummary, null, 2));
      await context.close();
    } finally {
      await browser.close();
    }

    // Capture Lighthouse mobile baseline on /, /check, /overview
    const lhBin = path.join(FRONTEND_DIR, 'node_modules', '.bin', process.platform === 'win32' ? 'lighthouse.cmd' : 'lighthouse');
    const lhResults = {};
    for (const r of ['/', '/check', '/overview']) {
      const outJson = path.join(OUT_DIR, `lh-${r === '/' ? 'landing' : r.slice(1)}.json`);
      try {
        execFileSync(
          lhBin,
          [
            `${FRONTEND_URL}${r}`,
            '--output=json',
            `--output-path=${outJson}`,
            '--chrome-flags=--headless=new --no-sandbox',
            '--only-categories=performance,accessibility',
            '--quiet',
          ],
          { cwd: FRONTEND_DIR, stdio: 'pipe', timeout: 60000 }
        );
        const lhr = JSON.parse(fs.readFileSync(outJson, 'utf8'));
        lhResults[r] = {
          performance: lhr.categories?.performance?.score,
          accessibility: lhr.categories?.accessibility?.score,
          lcpMs: lhr.audits?.['largest-contentful-paint']?.numericValue,
          cls: lhr.audits?.['cumulative-layout-shift']?.numericValue,
          tbtMs: lhr.audits?.['total-blocking-time']?.numericValue,
          inpMs: lhr.audits?.['interaction-to-next-paint']?.numericValue ?? null,
        };
      } catch (err) {
        lhResults[r] = { error: String(err?.message || err) };
      }
    }
    fs.writeFileSync(path.join(OUT_DIR, 'lighthouse-before.json'), JSON.stringify(lhResults, null, 2));

    console.log('GATE0_CAPTURE_DONE');
  } finally {
    cleanup();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
