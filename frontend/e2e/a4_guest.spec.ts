import { test, expect } from '@playwright/test';
import { apiLoginAndGetToken } from './a4_helpers';

test.describe('A4 Guest Experience (Real Backend)', () => {
  test('landing preview computes work hours with NO backend call', async ({
    page,
  }) => {
    const apiRequests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/')) {
        apiRequests.push(`${req.method()} ${req.url()}`);
      }
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', {
        name: /See what a purchase really costs you before you pay/i,
      })
    ).toBeVisible();

    const previewAmount = page.locator('#preview-amount');
    const previewHourly = page.locator('#preview-hourly');
    await expect(previewAmount).toBeVisible();
    await previewAmount.fill('2500');
    await previewHourly.fill('250');

    await expect(page.getByText(/10(\.0)?\s*hours/i).first()).toBeVisible();
    expect(apiRequests).toEqual([]);
  });

  test('guest check returns a verdict and writes NOTHING to the database', async ({
    page,
  }) => {
    const email = `a4-guest-verifier-${Date.now()}@clar.local`;
    const token = await apiLoginAndGetToken(page, email);

    const beforeRes = await page.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(beforeRes.status()).toBe(200);
    const beforeBody = (await beforeRes.json()) as { total: number; items: unknown[] };

    const guestRes = await page.request.post('/api/simulate/guest', {
      data: {
        amount: 6000,
        category: 'shopping',
        is_essential: false,
        monthly_income: 40000,
        hourly_earnings: 250,
        spends_per_day: 2,
        small_spend_total: 1500,
      },
    });
    expect(guestRes.status()).toBe(200);
    const guestBody = (await guestRes.json()) as {
      decision_id: string | null;
      verdict: string;
      reasons: string[];
    };
    expect(guestBody.decision_id).toBeNull();
    expect(['ALLOW', 'WARN', 'REFLECT']).toContain(guestBody.verdict);
    expect(guestBody.reasons.length).toBeGreaterThan(0);

    const afterRes = await page.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(afterRes.status()).toBe(200);
    const afterBody = (await afterRes.json()) as { total: number; items: unknown[] };
    expect(afterBody.total).toBe(beforeBody.total);
  });
});
