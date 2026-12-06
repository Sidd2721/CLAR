import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { VERDICT_LABELS, signInWithQuickLogin } from './a4_helpers';

async function scanAxe(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const critical = results.violations.filter((v) => v.impact === 'critical');
  const serious = results.violations.filter((v) => v.impact === 'serious');

  console.log(
    `AXE_SCAN [${label}]: total=${results.violations.length}, critical=${critical.length}, serious=${serious.length}`
  );
  if (critical.length > 0 || serious.length > 0) {
    console.log(
      `AXE_ISSUES [${label}]:`,
      JSON.stringify(
        [...critical, ...serious].map((c) => ({
          id: c.id,
          impact: c.impact,
          description: c.description,
          targets: c.nodes.slice(0, 3).map((n) => n.target),
        }))
      )
    );
  }
  expect(critical, `Expected 0 critical axe violations on ${label}`).toHaveLength(0);
  expect(serious, `Expected 0 serious axe violations on ${label}`).toHaveLength(0);
}

async function switchTheme(page: Page, mode: 'light' | 'dark') {
  const isDark = await page.evaluate(() =>
    document.documentElement.classList.contains('dark')
  );
  if ((mode === 'dark' && !isDark) || (mode === 'light' && isDark)) {
    const btn = page.getByRole('button', {
      name: mode === 'dark' ? /Switch to dark theme/i : /Switch to light theme/i,
    });
    if ((await btn.count()) > 0) {
      await btn.first().click();
      await page.waitForTimeout(150);
    }
  }
}

test.describe('A4 Accessibility Gate (axe-core Light & Dark)', () => {
  test('zero critical or serious axe findings on public pages (/ and /login and /data-sources)', async ({
    page,
  }) => {
    for (const theme of ['light', 'dark'] as const) {
      await page.goto('/');
      await switchTheme(page, theme);
      await expect(
        page.getByRole('heading', {
          name: /See what a purchase really costs you before you pay/i,
        })
      ).toBeVisible();
      await scanAxe(page, `landing / (${theme})`);

      await page.goto('/login');
      await switchTheme(page, theme);
      await expect(page.getByRole('button', { name: /Continue as guest/i })).toBeVisible();
      await scanAxe(page, `login /login (${theme})`);

      await page.goto('/data-sources');
      await switchTheme(page, theme);
      await expect(page.getByRole('heading', { name: /Data sources/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /Refresh/i })).toBeEnabled();
      await scanAxe(page, `data-sources /data-sources (${theme})`);
    }
  });

  test('zero critical or serious axe findings on authenticated pages light & dark', async ({
    page,
  }) => {
    await signInWithQuickLogin(page, `a4-a11y-${Date.now()}@clar.local`);

    for (const theme of ['light', 'dark'] as const) {
      await page.goto('/overview');
      await switchTheme(page, theme);
      await expect(page.getByRole('heading', { name: /Your overview/i })).toBeVisible();
      await scanAxe(page, `overview (${theme})`);

      await page.goto('/check');
      await switchTheme(page, theme);
      await expect(page.locator('#amount')).toBeVisible();
      await scanAxe(page, `check form (${theme})`);

      if (theme === 'light') {
        await page.fill('#amount', '6000');
        await page.getByRole('button', { name: /Check this spend/i }).click();
        await expect(
          page
            .getByText(
              new RegExp(
                `^(${VERDICT_LABELS.ALLOW}|${VERDICT_LABELS.WARN}|${VERDICT_LABELS.REFLECT})$`
              )
            )
            .first()
        ).toBeVisible();
        await scanAxe(page, `check result (${theme})`);
      }

      await page.goto('/goals');
      await switchTheme(page, theme);
      await expect(page.getByRole('heading', { name: 'Savings goals', exact: true })).toBeVisible();
      await scanAxe(page, `goals (${theme})`);

      await page.goto('/history');
      await switchTheme(page, theme);
      await expect(page.getByRole('heading', { name: /Check history/i })).toBeVisible();
      await scanAxe(page, `history (${theme})`);

      await page.goto('/insights');
      await switchTheme(page, theme);
      await expect(page.getByRole('heading', { name: /Monthly insights/i })).toBeVisible();
      await scanAxe(page, `insights (${theme})`);

      await page.goto('/sandbox');
      await switchTheme(page, theme);
      await expect(page.getByText(/Try a spend/i)).toBeVisible();
      await scanAxe(page, `sandbox (${theme})`);

      await page.goto('/settings');
      await switchTheme(page, theme);
      await expect(page.getByRole('heading', { name: /Settings & privacy/i })).toBeVisible();
      await scanAxe(page, `settings (${theme})`);

      await page.goto('/onboarding');
      await switchTheme(page, theme);
      await expect(page.getByRole('heading', { name: /Set your baseline numbers/i })).toBeVisible();
      await scanAxe(page, `onboarding (${theme})`);
    }
  });
});
