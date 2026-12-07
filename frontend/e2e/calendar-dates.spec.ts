import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInWithQuickLogin } from './a4_helpers';

async function scanAxe(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const critical = results.violations.filter((v) => v.impact === 'critical');
  const serious = results.violations.filter((v) => v.impact === 'serious');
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

test.describe('Calendar Dates E2E & Accessibility', () => {
  test('1. /check planned date draft restore, sent & stored, keyboard Escape & 390px no overflow', async ({
    page,
  }) => {
    await signInWithQuickLogin(page, 'cal-check@clar.local');
    await page.goto('/check');

    // Fill amount and pick "Tomorrow" in Planned date popover
    await page.locator('#amount').fill('2500');
    const trigger = page.locator('#planned-date');
    await expect(trigger).toBeVisible();
    await trigger.click();
    await page.getByRole('button', { name: 'Tomorrow' }).click();
    const chosenLabel = (await trigger.innerText()).trim();

    // Simulate 401 / reload draft restore before submit
    await page.goto('/check');
    await expect(page.locator('#amount')).toHaveValue('2,500');
    await expect(page.locator('#planned-date')).toContainText(chosenLabel);

    // Verify Escape closes & returns focus to trigger
    await page.locator('#planned-date').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#planned-date')).toBeFocused();

    // 390px mobile viewport: calendar open in Sheet with no horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#planned-date').click();
    await expect(page.getByRole('button', { name: 'Tomorrow' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1280, height: 800 });

    // Submit check and verify POST /api/simulate includes planned_date & result card displays it
    const [simResp] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes('/api/simulate') && r.request().method() === 'POST'
      ),
      page.getByRole('button', { name: /Check this spend/i }).click(),
    ]);
    expect(simResp.status()).toBe(200);
    const reqJson = simResp.request().postDataJSON() as { planned_date?: string };
    expect(reqJson.planned_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await expect(page.getByText(/Planned for /i)).toBeVisible();
  });

  test('2. /history date range filter, URL restore, invalid fallback, mutual exclusion & CSV export', async ({
    page,
  }) => {
    await signInWithQuickLogin(page, 'cal-history@clar.local');
    await page.goto('/check');
    await page.locator('#amount').fill('1200');
    await page.getByRole('button', { name: /Check this spend/i }).click();
    await expect(page.getByLabel('Spending check result')).toBeVisible();

    // Navigate to /history and select "Today" range preset
    await page.goto('/history');
    await page.getByRole('button', { name: /Date range:/i }).click();
    await page.getByRole('button', { name: 'Today', exact: true }).click();
    await expect(page).toHaveURL(/from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/);
    await expect(page.getByText('1,200').first()).toBeVisible();

    // CSV export with range
    const [csvResp] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/decisions/export/csv')),
      page.getByRole('button', { name: /Export CSV/i }).click(),
    ]);
    expect(csvResp.status()).toBe(200);
    expect(csvResp.url()).toContain('date_from=');

    // Mutual exclusion: clearing range restores month param
    await page.getByRole('button', { name: 'Clear date range' }).click();
    await expect(page).toHaveURL(/month=\d{4}-\d{2}/);

    // Invalid URL fallback
    await page.goto('/history?from=2026-12-20&to=2026-12-10');
    await expect(page).toHaveURL(/month=\d{4}-\d{2}/);
  });

  test('3. /goals target date saved and shown with days left', async ({ page }) => {
    await signInWithQuickLogin(page, 'cal-goals@clar.local');
    await page.goto('/goals');
    await page.getByRole('button', { name: /Add goal/i }).first().click();
    await page.locator('#sheet-goal-title').fill('Calendar Test Goal');
    await page.locator('#sheet-goal-target').fill('50000');
    await page.locator('#sheet-goal-monthly').fill('5000');

    await page.locator('#sheet-goal-target-date').click();
    await page.getByRole('button', { name: /Next month/i }).click();
    await page.getByRole('gridcell', { name: '15' }).first().click();

    await page.getByRole('button', { name: /Save goal/i }).click();
    await expect(page.getByText('Calendar Test Goal')).toBeVisible();
    await expect(page.getByText(/days left\)/i).first()).toBeVisible();
  });

  test('4. /insights custom range URL params', async ({ page }) => {
    await signInWithQuickLogin(page, 'cal-insights@clar.local');
    await page.goto('/insights');
    await page.getByRole('button', { name: /Date range:/i }).click();
    await page.getByRole('button', { name: 'Last 7 days' }).click();
    await expect(page).toHaveURL(/from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/);
  });

  test('5. Axe accessibility (light & dark, closed & open) + reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await signInWithQuickLogin(page, 'cal-a11y@clar.local');

    for (const mode of ['light', 'dark'] as const) {
      await switchTheme(page, mode);

      await page.goto('/check');
      await scanAxe(page, `/check closed (${mode})`);
      await page.locator('#planned-date').click();
      await expect(page.getByRole('grid')).toBeVisible();
      await scanAxe(page, `/check open (${mode})`);
      await page.keyboard.press('Escape');

      await page.goto('/history');
      await scanAxe(page, `/history closed (${mode})`);
      await page.getByRole('button', { name: /Date range:/i }).click();
      await expect(page.getByRole('grid')).toBeVisible();
      await scanAxe(page, `/history open (${mode})`);
      await page.keyboard.press('Escape');

      await page.goto('/goals');
      await scanAxe(page, `/goals closed (${mode})`);

      await page.goto('/insights');
      await scanAxe(page, `/insights closed (${mode})`);
      await page.getByRole('button', { name: /Date range:/i }).click();
      await expect(page.getByRole('grid')).toBeVisible();
      await scanAxe(page, `/insights open (${mode})`);
      await page.keyboard.press('Escape');
    }
  });
});
