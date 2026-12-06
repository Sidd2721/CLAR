import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';
import { apiLoginAndGetToken, signInWithQuickLogin } from './a4_helpers';

const SCREENSHOT_DIR = path.resolve(
  'C:/Users/avadu/.gemini/antigravity/brain/831a843e-b448-46f5-a4ce-dbd593d5b42f/scratch/screenshots'
);

test.describe('A5 Full Product Flows, Motion, Production & Visual Gates', () => {
  test('goals CRUD, history MonthStepper + CSV + delete, insights empty + hint, settings export + delete account', async ({
    page,
  }) => {
    const email = `a5-crud-${Date.now()}@clar.local`;
    await signInWithQuickLogin(page, email, '**/overview');

    // 1. Goals CRUD & Impact
    await page.getByRole('link', { name: 'Goals' }).first().click();
    await page.waitForURL('**/goals');
    await page.getByRole('button', { name: /Add your first goal|Add goal/i }).click();
    await page.fill('#sheet-goal-title', 'Emergency Cushion');
    await page.fill('#sheet-goal-target', '100000');
    await page.fill('#sheet-goal-saved', '20000');
    await page.fill('#sheet-goal-monthly', '10000');
    await page.getByRole('button', { name: /Save goal/i }).click();
    await expect(page.getByRole('heading', { name: 'Emergency Cushion' })).toBeVisible({
      timeout: 5000,
    });
    await expect(page.getByText(/Current pace finishes in 8(\.0)? months/i)).toBeVisible();

    // 2. Run a check so History & Insights have data, then inspect History filters + CSV + delete
    await page.getByRole('link', { name: 'Check a spend' }).first().click();
    await page.waitForURL('**/check');
    await page.fill('#amount', '4500');
    await page.getByRole('button', { name: /Check this spend/i }).click();
    await expect(page.getByText(/₹4,500/).first()).toBeVisible();

    await page.goto('/history');
    await expect(page.getByText(/₹4,500/).first()).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export CSV/i }).click();
    const dl = await downloadPromise;
    expect(dl.suggestedFilename()).toContain('.csv');

    // Delete check
    await page.getByRole('button', { name: 'Delete check' }).first().click();
    await expect(page.getByText(/No checks match this view/i)).toBeVisible({ timeout: 5000 });

    // 3. Insights MonthStepper + empty previous month + Pause rate explanation
    await page.getByRole('link', { name: 'Insights' }).first().click();
    await page.waitForURL('**/insights');
    await page.getByRole('button', { name: /Previous month/i }).click();
    await expect(page.getByText(/No checks in /i)).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: /How pause rate is calculated/i }).click();
    await expect(page.getByText(/Think twice \+ Pause and reconsider/i)).toBeVisible();

    // 4. Settings profile save + persona + export + DELETE confirmation
    await page.goto('/settings');
    await page.fill('#set-income', '65000');
    await page.getByRole('button', { name: /Save changes/i }).click();
    await expect(page.getByText(/Profile and preferences saved/i)).toBeVisible();

    const jsonDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export my data/i }).click();
    const jsonDl = await jsonDownloadPromise;
    expect(jsonDl.suggestedFilename()).toContain('.json');

    await page.getByRole('button', { name: /Delete account & all data/i }).click();
    await page.getByLabel(/Type DELETE to confirm/i).fill('DELETE');
    await page.getByRole('button', { name: /Delete permanently/i }).click();
    await page.waitForURL('**/');
  });

  test('TimeRibbon keyboard & reduced-motion accessibility + production /local-auth 404 check', async ({
    page,
  }) => {
    // 1. /local-auth is blocked with 404 in production Next server
    const localAuthRes = await page.request.post('/local-auth', {
      data: { email: 'probe@clar.local' },
    });
    expect([404, 403]).toContain(localAuthRes.status());

    // 2. TimeRibbon keyboard navigation on Landing Preview
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const slider = page.getByRole('slider', {
      name: /Spend shown in working blocks/i,
    });
    await expect(slider).toBeVisible();
    await slider.focus();
    const beforeVal = await slider.getAttribute('aria-valuenow');
    await slider.press('Home');
    await expect(slider).toHaveAttribute('aria-valuenow', '1');
    await slider.press('Shift+ArrowRight');
    const afterShiftVal = Number(await slider.getAttribute('aria-valuenow'));
    expect(afterShiftVal).toBeGreaterThanOrEqual(5);
    await slider.press('End');
    const endVal = Number(await slider.getAttribute('aria-valuenow'));
    expect(endVal).toBeGreaterThanOrEqual(Number(beforeVal || 1));
  });

  test('responsive layout + light & dark visual screenshots across viewports', async ({
    page,
  }) => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const email = `a5-visual-${Date.now()}@clar.local`;
    const token = await apiLoginAndGetToken(page, email);
    await page.request.put('/api/profile', {
      headers: { Authorization: `Bearer ${token}` },
      data: { monthly_income: 50000, hourly_earnings: 300, discretionary_budget: 20000 },
    });
    await page.request.post('/api/simulate', {
      headers: { Authorization: `Bearer ${token}` },
      data: { amount: 6500, category: 'shopping', is_essential: false },
    });

    const viewports = [
      { name: 'mobile-390', width: 390, height: 844 },
      { name: 'tablet-768', width: 768, height: 1024 },
      { name: 'desktop-1440', width: 1440, height: 900 },
    ];

    await page.setViewportSize({ width: 1440, height: 900 });
    await signInWithQuickLogin(page, email, '**/overview');

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ['/', '/overview', '/check', '/sandbox']) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
        );
        expect(overflow, `Horizontal overflow on ${route} at ${vp.name}`).toBeFalsy();

        const slug = route === '/' ? 'landing' : route.slice(1);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `${slug}-${vp.name}-light.png`),
          fullPage: false,
        });
      }
    }

    // Dark mode desktop captures
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/overview');
    const darkToggle = page.getByRole('button', { name: /Switch to dark theme/i });
    if ((await darkToggle.count()) > 0) {
      await darkToggle.click();
      await page.waitForTimeout(200);
    }
    for (const route of ['/overview', '/check', '/sandbox']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const slug = route.slice(1);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${slug}-desktop-1440-dark.png`),
        fullPage: false,
      });
    }
  });
});
