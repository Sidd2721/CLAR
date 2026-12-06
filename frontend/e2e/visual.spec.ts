import { test, expect, type Page } from '@playwright/test';
import { signInWithQuickLogin } from './helpers';

const DIFF_OPTIONS = {
  maxDiffPixelRatio: 0.02,
  animations: 'disabled' as const,
  fullPage: true,
};

async function setTheme(page: Page, theme: 'light' | 'dark') {
  await page.evaluate((t) => {
    localStorage.setItem('theme', t);
    document.documentElement.classList.toggle('dark', t === 'dark');
  }, theme);
  await page.waitForTimeout(150);
}

test.describe('Visual Regression (Light & Dark Themes)', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`visual snapshots in ${theme} theme`, async ({ page }) => {
      // 1. Landing
      await page.goto('/');
      await setTheme(page, theme);
      await expect(page).toHaveScreenshot(`landing-${theme}.png`, DIFF_OPTIONS);

      // Sign in
      await signInWithQuickLogin(page, `visual-${theme}@clar.local`);

      // 2. Check (/app form)
      await page.getByRole('link', { name: 'Simulate' }).click();
      await page.waitForURL('**/app');
      await setTheme(page, theme);
      await expect(page.locator('#amount')).toBeVisible();
      await expect(page).toHaveScreenshot(`check-${theme}.png`, DIFF_OPTIONS);

      // 3. Result (/app decision card)
      await page.fill('#amount', '6000');
      await page.getByRole('button', { name: /Get Decision/i }).click();
      await expect(
        page.getByText(/^(ALLOW|WARN|REFLECT)$/).first()
      ).toBeVisible();
      await setTheme(page, theme);
      await expect(page).toHaveScreenshot(`result-${theme}.png`, DIFF_OPTIONS);

      // 4. Overview (/dashboard)
      await page.getByRole('link', { name: 'Dashboard' }).click();
      await page.waitForURL('**/dashboard');
      await setTheme(page, theme);
      await expect(page.getByText('Awareness Dashboard')).toBeVisible();
      await expect(page).toHaveScreenshot(`overview-${theme}.png`, DIFF_OPTIONS);

      // 5. Practice (/sandbox)
      await page.getByRole('link', { name: 'Sandbox' }).click();
      await page.waitForURL('**/sandbox');
      await setTheme(page, theme);
      await expect(page.getByText('Sandbox Mode')).toBeVisible();
      await expect(page).toHaveScreenshot(`practice-${theme}.png`, DIFF_OPTIONS);
    });
  }
});
