import { test, expect } from '@playwright/test';
import { VERDICT_LABELS, signInWithQuickLogin } from './a4_helpers';

test.describe('A4 Determinism Promise (Real Backend)', () => {
  test('same input twice produces identical verdict AND identical reasons word for word', async ({
    page,
  }) => {
    const email = `a4-determinism-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email);

    await page.getByRole('link', { name: 'Check a spend' }).first().click();
    await page.waitForURL('**/check');

    const submitSameInput = async () => {
      await page.fill('#amount', '6000');
      await page.getByRole('radio', { name: /Shopping/i }).click();

      const editBtn = page.getByRole('button', { name: /^Edit$/i });
      if ((await editBtn.count()) > 0 && (await editBtn.isVisible())) {
        await editBtn.click();
      }

      await page.fill('#monthlyIncome', '40000');
      await page.fill('#hourlyIncome', '250');
      await page.fill('#dailySpendCount', '2');
      await page.fill('#monthlyMicroSpendTotal', '1500');

      const simPromise = page.waitForResponse(
        (res) =>
          res.url().includes('/api/simulate') &&
          !res.url().includes('/guest') &&
          res.request().method() === 'POST'
      );
      await page.getByRole('button', { name: /Check this spend/i }).click();
      const res = await simPromise;
      expect(res.status()).toBe(200);
      const body = (await res.json()) as {
        verdict: 'ALLOW' | 'WARN' | 'REFLECT';
        reasons: string[];
        sentence: string;
        score: number;
      };

      await expect(
        page.getByText(VERDICT_LABELS[body.verdict]).first()
      ).toBeVisible();
      if (body.reasons.length > 0) {
        const reasonToggle = page.getByRole('button', { name: /Why we said this/i });
        if ((await reasonToggle.getAttribute('aria-expanded')) === 'false') {
          await reasonToggle.click();
        }
        for (const reason of body.reasons) {
          await expect(page.getByText(reason)).toBeVisible();
        }
      }
      return body;
    };

    const run1 = await submitSameInput();
    await page.getByRole('button', { name: /Check another spend/i }).click();
    await expect(page.locator('#amount')).toBeVisible();
    const run2 = await submitSameInput();

    expect(run1.verdict).toBe(run2.verdict);
    expect(run1.score).toBe(run2.score);
    expect(run1.sentence).toBe(run2.sentence);
    expect(run1.reasons.length).toBeGreaterThan(0);
    expect(run1.reasons).toEqual(run2.reasons);
  });
});
