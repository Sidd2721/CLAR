import { test, expect } from '@playwright/test';
import { apiLoginAndGetToken, signInWithQuickLogin } from './helpers';

test.describe('Trust-Bug Regressions', () => {
  test('user with 25 decisions sees uncapped dashboard totals (not capped at 20)', async ({
    page,
  }) => {
    const email = `uncapped-25-${Date.now()}@clar.local`;
    const token = await apiLoginAndGetToken(page, email);

    // Create 25 decisions of ₹1,000 each => ₹25,000 total
    for (let i = 0; i < 25; i++) {
      const res = await page.request.post('/api/simulate', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          amount: 1000,
          category: 'food',
          persona: 'aspirant',
          daily_spend_count: 1,
          monthly_micro_spend_total: 500,
          monthly_income: 40000,
          hourly_income: 250,
          goal_active: false,
        },
      });
      expect(res.status()).toBe(200);
    }

    await signInWithQuickLogin(page, email);
    await expect(page.getByText('Awareness Dashboard')).toBeVisible();

    // Total evaluated must reflect all 25 decisions (₹25,000), not 20 (₹20,000)
    await expect(page.getByText('25', { exact: true }).first()).toBeVisible({
      timeout: 5000,
    });
    await expect(page.getByText(/₹25,000/)).toBeVisible({ timeout: 5000 });
  });

  test('outcome recorded on device A is visible on device B (persisted in backend, not localStorage)', async ({
    browser,
  }) => {
    const email = `cross-device-${Date.now()}@clar.local`;

    // Device A: sign in, run a check, record outcome "Delayed"
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await signInWithQuickLogin(pageA, email);
    await pageA.getByRole('link', { name: 'Simulate' }).click();
    await pageA.waitForURL('**/app');
    await pageA.fill('#amount', '3500');
    await pageA.getByRole('button', { name: /Get Decision/i }).click();
    await pageA.getByRole('button', { name: 'Delayed' }).click();
    await expect(pageA.getByText(/Recorded: Delayed/i)).toBeVisible();
    await contextA.close();

    // Device B: brand new browser context (empty localStorage)
    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await signInWithQuickLogin(pageB, email);
    await expect(pageB.getByText('Awareness Dashboard')).toBeVisible();

    // Outcome recorded on Device A must be visible in Device B's dashboard
    await expect(pageB.getByText(/₹3,500/)).toBeVisible({ timeout: 5000 });
    await expect(pageB.getByText(/Delayed/i).first()).toBeVisible({
      timeout: 5000,
    });
    await contextB.close();
  });

  test('user A cannot see user B data (strict tenant isolation)', async ({
    browser,
  }) => {
    const ts = Date.now();
    const emailA = `isolation-a-${ts}@clar.local`;
    const emailB = `isolation-b-${ts}@clar.local`;

    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await signInWithQuickLogin(pageA, emailA);
    await pageA.getByRole('link', { name: 'Simulate' }).click();
    await pageA.waitForURL('**/app');
    await pageA.fill('#amount', '7777');
    await pageA.getByRole('button', { name: /Get Decision/i }).click();
    await expect(pageA.getByText(/^(ALLOW|WARN|REFLECT)$/).first()).toBeVisible();
    await contextA.close();

    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await signInWithQuickLogin(pageB, emailB);
    await expect(pageB.getByText('Awareness Dashboard')).toBeVisible();
    await expect(pageB.getByText(/₹7,777/)).toHaveCount(0);

    const tokenB = await apiLoginAndGetToken(pageB, emailB);
    const decRes = await pageB.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect(decRes.status()).toBe(200);
    expect(await decRes.json()).toEqual([]);
    await contextB.close();
  });

  test('practice sandbox writes nothing to the decision log', async ({ page }) => {
    const email = `sandbox-isolation-${Date.now()}@clar.local`;
    const token = await apiLoginAndGetToken(page, email);

    const beforeRes = await page.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(beforeRes.status()).toBe(200);
    const beforeCount = ((await beforeRes.json()) as unknown[]).length;

    await signInWithQuickLogin(page, email);
    await page.getByRole('link', { name: 'Sandbox' }).click();
    await page.waitForURL('**/sandbox');
    await expect(page.getByText('Sandbox Mode')).toBeVisible();

    await page.fill('#amount', '1234');
    await page.getByRole('button', { name: /Get Decision/i }).click();
    await expect(page.getByText(/^(ALLOW|WARN|REFLECT)$/).first()).toBeVisible();

    const afterRes = await page.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(afterRes.status()).toBe(200);
    const afterCount = ((await afterRes.json()) as unknown[]).length;
    expect(afterCount).toBe(beforeCount);
  });
});
