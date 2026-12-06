import { test, expect } from '@playwright/test';
import { signInWithQuickLogin } from './a4_helpers';

test.describe('A4 Recovery & Example Numbers Banner (Real Backend)', () => {
  test('session expiry mid-form restores draft after re-login', async ({
    page,
  }) => {
    const email = `a4-recovery-draft-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');

    await page.getByRole('link', { name: 'Check a spend' }).first().click();
    await page.waitForURL('**/check');

    await page.fill('#amount', '4321');
    await page.fill('#monthlyIncome', '55000');

    // Simulate expired token before submit -> triggers 401 handler + exact draft recovery toast
    await page.evaluate(() => {
      localStorage.setItem('clar_token', 'expired.invalid.token');
    });
    await page.getByRole('button', { name: /Check this spend/i }).click();

    await expect(
      page.getByText(/You've been signed out\. Sign in to keep your checks\. Your draft is saved\./i)
    ).toBeVisible({ timeout: 5000 });

    // Re-login: because draft exists, login redirects back to /check and restores values
    await page.locator('main').getByRole('link', { name: /Sign in/i }).click();
    await page.waitForURL('**/login**');
    await page.fill('#auth-email', email);
    await page.fill('#auth-password', 'ClarTestPassword!123');
    await page.getByRole('button', { name: /Sign in with email/i }).click();
    await page.waitForURL('**/check');

    await expect(page.locator('#amount')).toHaveValue('4,321', { timeout: 5000 });
    await expect(page.locator('#monthlyIncome')).toHaveValue('55000', {
      timeout: 5000,
    });
  });

  test('"Using example numbers" banner appears until profile numbers are saved', async ({
    page,
  }) => {
    const email = `a4-example-banner-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');

    await page.getByRole('link', { name: 'Check a spend' }).first().click();
    await page.waitForURL('**/check');

    await expect(page.getByText(/Using example numbers/i)).toBeVisible({
      timeout: 5000,
    });

    await page.fill('#monthlyIncome', '45000');
    await page.getByRole('button', { name: /Save numbers/i }).click();
    await expect(page.getByText(/Using example numbers/i)).toHaveCount(0, {
      timeout: 5000,
    });
  });
});
