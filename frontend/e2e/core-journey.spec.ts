import { test, expect } from '@playwright/test';
import {
  ALL_CATEGORIES,
  CATEGORY_LABELS,
  signInWithQuickLogin,
} from './helpers';

test.describe('Core Journey (Real Backend)', () => {
  test('sign in -> submit all 8 categories -> see verdict & reasons -> dashboard history -> record outcome -> sign out', async ({
    page,
  }) => {
    const email = `core-journey-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email);

    await page.getByRole('link', { name: 'Simulate' }).click();
    await page.waitForURL('**/app');

    for (let i = 0; i < ALL_CATEGORIES.length; i++) {
      const cat = ALL_CATEGORIES[i];
      const label = CATEGORY_LABELS[cat];
      const amount = String(1000 + i * 500);

      await page.fill('#amount', amount);
      await page.locator('#category').click();
      await page.getByRole('option', { name: label, exact: true }).click();

      const simPromise = page.waitForResponse(
        (res) => res.url().includes('/api/simulate') && res.request().method() === 'POST'
      );
      await page.getByRole('button', { name: /Get Decision/i }).click();
      const simRes = await simPromise;
      expect(simRes.status()).toBe(200);
      const simBody = (await simRes.json()) as {
        decision: 'ALLOW' | 'WARN' | 'REFLECT';
        reasons: string[];
      };

      expect(['ALLOW', 'WARN', 'REFLECT']).toContain(simBody.decision);
      await expect(page.getByText(simBody.decision, { exact: true }).first()).toBeVisible();
      if (simBody.reasons.length > 0) {
        await expect(page.getByText(simBody.reasons[0])).toBeVisible();
      }

      if (i < ALL_CATEGORIES.length - 1) {
        await page.getByRole('button', { name: /Check Another Spend/i }).click();
        await expect(page.locator('#amount')).toBeVisible();
      }
    }

    // Record outcome on the final decision card
    await page.getByRole('button', { name: 'Delayed' }).click();
    await expect(page.getByText(/Recorded: Delayed/i)).toBeVisible();

    // Navigate to Dashboard and verify decision history & outcome
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await page.waitForURL('**/dashboard');
    await expect(page.getByText('Awareness Dashboard')).toBeVisible();
    await expect(page.getByText('Reported Skipped / Delayed')).toBeVisible();
    await expect(page.getByText('health').first()).toBeVisible();

    // Sign out returns to /login
    await page.getByRole('button', { name: /Logout/i }).click();
    await page.waitForURL('**/login');
    await expect(page.getByText('Sign in to CLAR')).toBeVisible();
  });
});
