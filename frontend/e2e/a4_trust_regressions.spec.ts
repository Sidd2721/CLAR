import { test, expect } from '@playwright/test';
import {
  VERDICT_LABELS,
  apiLoginAndGetToken,
  signInWithQuickLogin,
} from './a4_helpers';

test.describe('A4 Trust-Bug Regressions (Real Backend)', () => {
  test('user with 25 decisions sees uncapped overview totals (not capped at 20)', async ({
    page,
  }) => {
    const email = `a4-uncapped-25-${Date.now()}@clar.local`;
    const token = await apiLoginAndGetToken(page, email);

    await page.request.put('/api/profile', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        monthly_income: 40000,
        hourly_earnings: 250,
        spends_per_day: 1,
        small_spend_total: 500,
      },
    });

    for (let i = 0; i < 25; i++) {
      const res = await page.request.post('/api/simulate', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          amount: 1000,
          category: 'food',
          is_essential: false,
        },
      });
      expect(res.status()).toBe(200);
    }

    await signInWithQuickLogin(page, email);
    await expect(page.getByRole('heading', { name: /Your overview/i })).toBeVisible();

    await expect(page.getByText('25', { exact: true }).first()).toBeVisible({
      timeout: 5000,
    });
    await expect(page.getByText(/₹25,000/).first()).toBeVisible({ timeout: 5000 });
  });

  test('outcome recorded on device A is visible on device B (persisted in backend, not localStorage)', async ({
    browser,
  }) => {
    const email = `a4-cross-device-${Date.now()}@clar.local`;

    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await signInWithQuickLogin(pageA, email);
    await pageA.getByRole('link', { name: 'Check a spend' }).first().click();
    await pageA.waitForURL('**/check');
    await pageA.fill('#amount', '3500');
    await pageA.getByRole('button', { name: /Check this spend/i }).click();
    await expect(pageA.getByRole('button', { name: /Wait a few days/i })).toBeVisible();

    const outcomePromise = pageA.waitForResponse(
      (res) =>
        res.url().includes('/api/decisions/') &&
        res.url().includes('/outcome') &&
        res.request().method() === 'POST'
    );
    await pageA.getByRole('button', { name: /Wait a few days/i }).click();
    const outcomeRes = await outcomePromise;
    expect(outcomeRes.status()).toBe(200);
    await expect(pageA.getByText(/Saved to your history/i)).toBeVisible();
    await contextA.close();

    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await signInWithQuickLogin(pageB, email);
    await expect(pageB.getByRole('heading', { name: /Your overview/i })).toBeVisible();

    await expect(pageB.getByText(/₹3,500/).first()).toBeVisible({ timeout: 5000 });
    await expect(pageB.getByText(/Waiting/i).first()).toBeVisible({
      timeout: 5000,
    });
    await contextB.close();
  });

  test('user A cannot see user B data (strict tenant isolation)', async ({
    browser,
  }) => {
    const ts = Date.now();
    const emailA = `a4-isolation-a-${ts}@clar.local`;
    const emailB = `a4-isolation-b-${ts}@clar.local`;

    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await signInWithQuickLogin(pageA, emailA);
    await pageA.getByRole('link', { name: 'Check a spend' }).first().click();
    await pageA.waitForURL('**/check');
    await pageA.fill('#amount', '7777');
    await pageA.getByRole('button', { name: /Check this spend/i }).click();
    await expect(
      pageA
        .getByText(
          new RegExp(
            `^(${VERDICT_LABELS.ALLOW}|${VERDICT_LABELS.WARN}|${VERDICT_LABELS.REFLECT})$`
          )
        )
        .first()
    ).toBeVisible();
    await contextA.close();

    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await signInWithQuickLogin(pageB, emailB);
    await expect(pageB.getByRole('heading', { name: /Your overview/i })).toBeVisible();
    await expect(pageB.getByText(/₹7,777/)).toHaveCount(0);

    const tokenB = await apiLoginAndGetToken(pageB, emailB);
    const decRes = await pageB.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect(decRes.status()).toBe(200);
    const bodyB = (await decRes.json()) as { total: number; items: unknown[] };
    expect(bodyB.total).toBe(0);
    expect(bodyB.items).toEqual([]);
    await contextB.close();
  });

  test('practice mode writes nothing to the decision log', async ({ page }) => {
    const email = `a4-practice-isolation-${Date.now()}@clar.local`;
    const token = await apiLoginAndGetToken(page, email);

    const beforeRes = await page.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(beforeRes.status()).toBe(200);
    const beforeBody = (await beforeRes.json()) as { total: number };

    await signInWithQuickLogin(page, email);
    await page.getByRole('link', { name: 'Practice' }).first().click();
    await page.waitForURL('**/sandbox');
    await expect(page.getByText(/Try a spend/i)).toBeVisible();

    await page.fill('#amount', '1234');
    await page.getByRole('button', { name: /Try this spend/i }).click();
    await expect(
      page
        .getByText(
          new RegExp(
            `^(${VERDICT_LABELS.ALLOW}|${VERDICT_LABELS.WARN}|${VERDICT_LABELS.REFLECT})$`
          )
        )
        .first()
    ).toBeVisible();

    const afterRes = await page.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(afterRes.status()).toBe(200);
    const afterBody = (await afterRes.json()) as { total: number };
    expect(afterBody.total).toBe(beforeBody.total);
  });
});
