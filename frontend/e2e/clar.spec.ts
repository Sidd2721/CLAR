import { test, expect } from '@playwright/test';

const TEST_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMTExMTExMS0xMTExLTQxMTEtODExMS0xMTExMTExMTExMTEiLCJpc3MiOiJjbGFyIiwiYXVkIjoiY2xhci1hcGkifQ.test';

test.describe('CLAR End-to-End Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Route API calls deterministically so E2E works against live Next.js without requiring external DB/Google
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ access_token: TEST_JWT, token_type: 'bearer' }),
      });
    });

    await page.route('**/api/categories', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          'food',
          'shopping',
          'travel',
          'entertainment',
          'utilities',
          'other',
          'transport',
          'health',
        ]),
      });
    });

    await page.route('**/api/simulate', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          decision: 'REFLECT',
          reasons: [
            'This expense conflicts with your active financial goal.',
            'This amount could grow meaningfully if saved instead.',
          ],
        }),
      });
    });

    await page.route('**/api/benchmarks/time-cost*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          hours: 24,
          label: '24 hours of your work',
          message: null,
          time_cost: { hours: 24, label: '24 hours of your work' },
        }),
      });
    });

    await page.route('**/api/benchmarks?*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          benchmarks: {
            fd: '₹6000 could grow as a fixed deposit',
            gold: '₹6000 equals approx gold value',
            festival: '₹6000 covers a small celebration',
            time: '24 hours of your work time',
          },
        }),
      });
    });

    await page.route('**/api/decisions', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'dec-1',
            amount: 6000,
            category: 'shopping',
            decision: 'REFLECT',
            created_at: new Date().toISOString(),
          },
        ]),
      });
    });

    await page.route('**/api/insights/monthly*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          year: 2026,
          month: 12,
          total: 1,
          allow: 0,
          warn: 0,
          reflect: 1,
          mindful_rate: 100,
        }),
      });
    });

    await page.route('**/api/sandbox/simulate', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          decision: 'ALLOW',
          reasons: [],
          remaining_balance: 9500,
        }),
      });
    });

    await page.route('**/api/sandbox/ledger', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            amount: 500,
            decision: 'ALLOW',
            timestamp: new Date().toISOString(),
          },
        ]),
      });
    });
  });

  test('login -> submit -> decision card -> dashboard -> goal -> insights -> sandbox -> logout', async ({
    page,
  }) => {
    // 1. Login (capture login UI, then use One-Click Quick Sign-In)
    await page.goto('/login');
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'e2e/screenshots/login.png', fullPage: true });
    await page.getByRole('button', { name: /Continue in 1 Click/i }).click();
    await page.waitForURL('**/dashboard');

    // 2. Create a goal on Dashboard
    await page.fill('#goal-title', 'Laptop');
    await page.fill('#goal-target', '60000');
    await page.fill('#goal-monthly', '5000');
    await page.getByRole('button', { name: /Save Goal/i }).click();
    await expect(page.getByText(/Goal "Laptop" saved/i)).toBeVisible();

    // 3. Navigate to Simulate & select Family persona
    await page.getByRole('link', { name: 'Simulate' }).click();
    await page.waitForURL('**/app');
    await page.getByRole('radio', { name: 'Family' }).click();

    // 4. Submit spending intent
    await page.fill('#amount', '6000');
    await page.getByRole('button', { name: /Get Decision/i }).click();

    // 5. Verify Decision Card (Verdict, Awareness, Alignment, Alternatives, Record Outcome)
    await expect(page.getByText('REFLECT', { exact: true })).toBeVisible();
    await expect(page.getByText(/24 hours of your work/i)).toBeVisible();
    await expect(page.getByText(/Laptop/i)).toBeVisible();
    await expect(page.getByText(/Gold Equivalent/i)).toBeVisible();
    await expect(page.getByText(/Fixed Deposit/i)).toBeVisible();

    await page.getByRole('button', { name: 'Delayed' }).click();
    await expect(page.getByText(/Recorded: Delayed/i)).toBeVisible();

    // Screenshot 1: Decision Card (scroll to top & let button transition settle)
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'e2e/screenshots/decision-card.png', fullPage: true });

    // 6. Dashboard
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await page.waitForURL('**/dashboard');
    await expect(page.getByText('Awareness Dashboard')).toBeVisible();
    await expect(page.getByText('Reported Skipped / Delayed')).toBeVisible();

    // Screenshot 2: Dashboard
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'e2e/screenshots/dashboard.png', fullPage: true });

    // 7. Insights
    await page.getByRole('link', { name: 'Insights' }).click();
    await page.waitForURL('**/insights');
    await expect(page.getByRole('heading', { name: 'Monthly Insights' })).toBeVisible();
    await expect(page.getByText('100%')).toBeVisible();

    // 8. Sandbox
    await page.getByRole('link', { name: 'Sandbox' }).click();
    await page.waitForURL('**/sandbox');
    await expect(page.getByText('Sandbox Mode')).toBeVisible();
    await page.fill('#amount', '500');
    await page.getByRole('button', { name: /Get Decision/i }).click();
    await expect(page.getByText('ALLOW', { exact: true }).first()).toBeVisible();

    // 9. Logout returns to /login
    await page.getByRole('button', { name: /Logout/i }).click();
    await page.waitForURL('**/login');
    await expect(page.getByText('Sign in to CLAR')).toBeVisible();
  });
});
