import { test, expect } from '@playwright/test';
import { apiLoginAndGetToken } from './helpers';

test.describe('Guest Experience', () => {
  test('landing preview computes work hours without any backend call', async ({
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
      page.getByRole('heading', { name: /Think Clearly Before You Spend/i })
    ).toBeVisible();

    // Product requirement: landing page has an interactive preview that computes
    // work-hours cost locally without hitting the backend.
    const previewAmount = page.locator('[data-testid="landing-preview-amount"], input[name="previewAmount"], input[aria-label*="amount" i]').first();
    await expect(previewAmount).toBeVisible({ timeout: 5000 });
    await previewAmount.fill('2500');
    await expect(page.getByText(/hours/i).first()).toBeVisible();
    expect(apiRequests).toEqual([]);
  });

  test('guest check returns a verdict and writes NOTHING to the database', async ({
    page,
  }) => {
    // Verify DB baseline for a fresh user before guest check
    const email = `guest-check-verifier-${Date.now()}@clar.local`;
    const token = await apiLoginAndGetToken(page, email);
    const beforeRes = await page.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(beforeRes.status()).toBe(200);
    const beforeCount = ((await beforeRes.json()) as unknown[]).length;

    // Visit /app as an unauthenticated guest (no token in localStorage)
    await page.goto('/app');
    await expect(page.locator('#amount')).toBeVisible({ timeout: 5000 });
    await page.fill('#amount', '2500');
    await page.getByRole('button', { name: /Get Decision/i }).click();

    // Expect a deterministic verdict without requiring login
    await expect(
      page.getByText(/^(ALLOW|WARN|REFLECT)$/).first()
    ).toBeVisible({ timeout: 5000 });

    // Verify NOTHING was written to the database
    const afterRes = await page.request.get('/api/decisions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(afterRes.status()).toBe(200);
    const afterCount = ((await afterRes.json()) as unknown[]).length;
    expect(afterCount).toBe(beforeCount);
  });
});
