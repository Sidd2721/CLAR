import { test, expect } from '@playwright/test';
import { signInWithQuickLogin } from './helpers';

test.describe('Recovery & Onboarding State', () => {
  test('session expiry mid-form restores draft after re-login', async ({
    page,
  }) => {
    const email = `recovery-draft-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email);

    await page.getByRole('link', { name: 'Simulate' }).click();
    await page.waitForURL('**/app');

    // Fill out form mid-way
    await page.fill('#amount', '4321');
    await page.fill('#monthlyIncome', '55000');

    // Simulate session expiry (token removed/invalidated before submit)
    await page.evaluate(() => {
      localStorage.setItem('clar_token', 'expired.invalid.token');
    });
    await page.getByRole('button', { name: /Get Decision/i }).click();

    // User is prompted to sign in again
    await expect(
      page.getByText(/Sign in to Save & Evaluate/i)
    ).toBeVisible({ timeout: 5000 });

    // Re-login and return to /app
    await signInWithQuickLogin(page, email);
    await page.getByRole('link', { name: 'Simulate' }).click();
    await page.waitForURL('**/app');

    // Draft values should be restored
    await expect(page.locator('#amount')).toHaveValue('4321', { timeout: 5000 });
    await expect(page.locator('#monthlyIncome')).toHaveValue('55000', {
      timeout: 5000,
    });
  });

  test('"Using example numbers" banner appears until profile numbers are saved', async ({
    page,
  }) => {
    const email = `example-banner-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email);

    await page.getByRole('link', { name: 'Simulate' }).click();
    await page.waitForURL('**/app');

    await expect(page.getByText(/Using example numbers/i)).toBeVisible({
      timeout: 5000,
    });
  });
});
