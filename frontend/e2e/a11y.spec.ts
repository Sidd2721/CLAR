import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInWithQuickLogin } from './helpers';

async function scanAndAssertNoCritical(
  page: import('@playwright/test').Page,
  label: string
) {
  const results = await new AxeBuilder({ page }).analyze();
  const critical = results.violations.filter((v) => v.impact === 'critical');
  const serious = results.violations.filter((v) => v.impact === 'serious');

  console.log(
    `AXE_SCAN [${label}]: total=${results.violations.length}, critical=${critical.length}, serious=${serious.length}`
  );
  if (critical.length > 0) {
    console.log(
      `AXE_CRITICAL [${label}]:`,
      JSON.stringify(
        critical.map((c) => ({
          id: c.id,
          description: c.description,
          nodes: c.nodes.length,
        }))
      )
    );
  }
  expect(
    critical,
    `Expected 0 critical axe violations on ${label}`
  ).toHaveLength(0);
}

test.describe('Accessibility Gate (axe-core)', () => {
  test('zero critical axe findings on public pages (/ and /login)', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Think Clearly Before You Spend/i })
    ).toBeVisible();
    await scanAndAssertNoCritical(page, 'landing /');

    await page.goto('/login');
    await expect(page.getByText('Sign in to CLAR')).toBeVisible();
    await scanAndAssertNoCritical(page, 'login /login');
  });

  test('zero critical axe findings on authenticated pages (/app, /app result, /dashboard, /insights, /sandbox)', async ({
    page,
  }) => {
    await signInWithQuickLogin(page, `a11y-${Date.now()}@clar.local`);
    await scanAndAssertNoCritical(page, 'dashboard /dashboard');

    await page.getByRole('link', { name: 'Simulate' }).click();
    await page.waitForURL('**/app');
    await expect(page.locator('#amount')).toBeVisible();
    await scanAndAssertNoCritical(page, 'check /app');

    await page.fill('#amount', '6000');
    await page.getByRole('button', { name: /Get Decision/i }).click();
    await expect(page.getByText(/^(ALLOW|WARN|REFLECT)$/).first()).toBeVisible();
    await scanAndAssertNoCritical(page, 'result /app');

    await page.getByRole('link', { name: 'Insights' }).click();
    await page.waitForURL('**/insights');
    await expect(
      page.getByRole('heading', { name: 'Monthly Insights' })
    ).toBeVisible();
    await scanAndAssertNoCritical(page, 'insights /insights');

    await page.getByRole('link', { name: 'Sandbox' }).click();
    await page.waitForURL('**/sandbox');
    await expect(page.getByText('Sandbox Mode')).toBeVisible();
    await scanAndAssertNoCritical(page, 'sandbox /sandbox');
  });
});
