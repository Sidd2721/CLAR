import { test, expect } from '@playwright/test';
import { VERDICT_LABELS, signInViaUiRegister } from './a4_helpers';

test.describe('A4 Core Journey (Real Backend)', () => {
  test('register/sign-in -> check with verdict & reasons -> record outcome -> history shows it -> sign out', async ({
    page,
  }) => {
    const email = `a4-core-${Date.now()}@clar.local`;
    await signInViaUiRegister(page, email, '**/overview');
    await expect(page.getByRole('heading', { name: /Your overview/i })).toBeVisible();

    // Navigate to Check a spend
    await page.getByRole('link', { name: 'Check a spend' }).first().click();
    await page.waitForURL('**/check');
    await expect(page.locator('#amount')).toBeVisible();

    // Submit a check
    await page.fill('#amount', '6000');
    await page.getByRole('radio', { name: /Shopping/i }).click();

    const simPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/api/simulate') &&
        !res.url().includes('/guest') &&
        res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: /Check this spend/i }).click();
    const simRes = await simPromise;
    expect(simRes.status()).toBe(200);
    const simBody = (await simRes.json()) as {
      verdict: 'ALLOW' | 'WARN' | 'REFLECT';
      reasons: string[];
      sentence: string;
    };

    expect(['ALLOW', 'WARN', 'REFLECT']).toContain(simBody.verdict);
    await expect(
      page.getByText(VERDICT_LABELS[simBody.verdict]).first()
    ).toBeVisible();
    await expect(page.getByText(simBody.sentence).first()).toBeVisible();
    if (simBody.reasons.length > 0) {
      const reasonToggle = page.getByRole('button', { name: /Why we said this/i });
      if ((await reasonToggle.getAttribute('aria-expanded')) === 'false') {
        await reasonToggle.click();
      }
      await expect(page.getByText(simBody.reasons[0])).toBeVisible();
    }

    // Record outcome ("Wait a few days" -> delayed)
    const outcomePromise = page.waitForResponse(
      (res) =>
        res.url().includes('/api/decisions/') &&
        res.url().includes('/outcome') &&
        res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: /Wait a few days/i }).click();
    const outcomeRes = await outcomePromise;
    expect(outcomeRes.status()).toBe(200);
    await expect(page.getByText(/Saved to your history/i)).toBeVisible();

    // Navigate to Overview and verify recent checks shows the spend & outcome
    await page.getByRole('link', { name: 'Overview' }).first().click();
    await page.waitForURL('**/overview');
    await expect(page.getByRole('heading', { name: /Your overview/i })).toBeVisible();
    await expect(page.getByText(/₹6,000/).first()).toBeVisible();
    await expect(page.getByText(/Waiting/i).first()).toBeVisible();

    // Open Account menu -> Sign out returns to /login
    await page.getByRole('button', { name: /menu$/i }).click();
    await page.getByRole('menuitem', { name: /Sign out/i }).click();
    await page.waitForURL('**/login');
    await expect(page.getByRole('button', { name: /Continue as guest/i })).toBeVisible();
  });
});
