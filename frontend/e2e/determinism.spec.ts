import { test, expect } from '@playwright/test';
import { signInWithQuickLogin } from './helpers';

test.describe('Determinism Promise (Real Backend)', () => {
  test('same input twice produces identical verdict and identical reasons word for word', async ({
    page,
  }) => {
    const email = `determinism-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email);

    await page.getByRole('link', { name: 'Simulate' }).click();
    await page.waitForURL('**/app');

    const submitSameInput = async () => {
      await page.fill('#amount', '6000');
      await page.locator('#category').click();
      await page.getByRole('option', { name: 'Shopping', exact: true }).click();
      await page.fill('#monthlyIncome', '40000');
      await page.fill('#hourlyIncome', '250');
      await page.fill('#dailySpendCount', '2');
      await page.fill('#monthlyMicroSpendTotal', '1500');

      const simPromise = page.waitForResponse(
        (res) => res.url().includes('/api/simulate') && res.request().method() === 'POST'
      );
      await page.getByRole('button', { name: /Get Decision/i }).click();
      const res = await simPromise;
      expect(res.status()).toBe(200);
      const body = (await res.json()) as { decision: string; reasons: string[] };

      await expect(page.getByText(body.decision, { exact: true }).first()).toBeVisible();
      for (const reason of body.reasons) {
        await expect(page.getByText(reason)).toBeVisible();
      }
      return body;
    };

    const run1 = await submitSameInput();
    await page.getByRole('button', { name: /Check Another Spend/i }).click();
    const run2 = await submitSameInput();

    console.log('DETERMINISM_RUN_1:', JSON.stringify(run1));
    console.log('DETERMINISM_RUN_2:', JSON.stringify(run2));

    expect(run1.decision).toBe(run2.decision);
    expect(run1.reasons.length).toBeGreaterThan(0);
    expect(run1.reasons).toEqual(run2.reasons);
  });
});
