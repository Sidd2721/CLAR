import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium } = require('playwright');

const baseUrl = (process.argv[2] || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const outDir = path.resolve(process.cwd(), 'artifacts', 'live-smoke');

async function main() {
  const fs = await import('node:fs');
  fs.mkdirSync(outDir, { recursive: true });

  const healthRes = await fetch(`${baseUrl}/api/health`);
  const health = await healthRes.json();
  console.log(`HEALTH: ${healthRes.status} ${JSON.stringify(health)}`);

  const authCfgRes = await fetch(`${baseUrl}/auth-config`);
  const authCfg = authCfgRes.ok ? await authCfgRes.json() : {};
  const configured = Boolean(authCfg?.googleClientId);
  console.log(`AUTH_CONFIG: ${authCfgRes.status} configured=${configured}`);

  const googleProbe = await fetch(`${baseUrl}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_token: 'garbage-token-probe' }),
  });
  console.log(`GOOGLE_GARBAGE_PROBE: ${googleProbe.status}`);

  const guestSim = await fetch(`${baseUrl}/api/simulate/guest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: 6000,
      category: 'shopping',
      is_essential: false,
      monthly_income: 32000,
      hourly_earnings: 200,
      monthly_hours: 160,
      discretionary_budget: 5000,
      small_spend_total: 2000,
    }),
  });
  const guestBody = await guestSim.json();
  console.log(`GUEST_SIMULATE: ${guestSim.status} verdict=${guestBody.verdict} score=${guestBody.score}`);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const consoleErrors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });

  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(outDir, 'landing.png'), fullPage: false });

  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const iframeCount = await page.locator('iframe[src*="accounts.google.com"]').count();
  console.log(`LOGIN_GOOGLE_IFRAME_COUNT=${iframeCount}`);
  await page.screenshot({ path: path.join(outDir, 'login.png'), fullPage: false });

  await browser.close();
  console.log(`CONSOLE_ERRORS=${consoleErrors.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
