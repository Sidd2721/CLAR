import { test, expect, type Page } from '@playwright/test';

const TEST_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMTExMTExMS0xMTExLTQxMTEtODExMS0xMTExMTExMTExMTEiLCJpc3MiOiJjbGFyIiwiYXVkIjoiY2xhci1hcGkifQ.test';

async function seedAuthToken(page: Page) {
  await page.addInitScript((token: string) => {
    window.localStorage.setItem('clar_token', token);
  }, TEST_JWT);
}

async function setTheme(page: Page, theme: 'light' | 'dark') {
  await page.evaluate((t) => {
    window.localStorage.setItem('theme', t);
    const root = document.documentElement;
    if (t === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, theme);
  await page.waitForTimeout(200);
}

test.describe('CLAR Missing Pages & Feature Gaps', () => {
  test('Onboarding: auto-fill hourly, select persona, save via PATCH /api/profile, screenshots', async ({
    page,
  }) => {
    await seedAuthToken(page);

    let patchedProfile: Record<string, unknown> | null = null;

    await page.route('**/api/profile', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            monthly_income: 30000,
            hourly_income: 188,
            persona: 'salaried',
            goal_active: true,
          }),
        });
        return;
      }
      if (route.request().method() === 'PATCH') {
        patchedProfile = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(patchedProfile),
        });
        return;
      }
      await route.continue();
    });

    // Stub /overview so navigation completes cleanly even if /overview is not built yet
    await page.route('**/overview', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<html><body><h1>Overview</h1></body></html>',
      });
    });

    await page.goto('/onboarding');
    await expect(
      page.getByRole('heading', { name: 'Set your baseline' })
    ).toBeVisible();
    await expect(
      page.getByText('This changes the words, never the verdict')
    ).toBeVisible();

    await setTheme(page, 'light');
    await page.screenshot({
      path: 'e2e/screenshots/onboarding-light.png',
      fullPage: true,
    });
    await setTheme(page, 'dark');
    await page.screenshot({
      path: 'e2e/screenshots/onboarding-dark.png',
      fullPage: true,
    });
    await setTheme(page, 'light');

    await page.fill('#onboarding-monthly-income', '48000');
    await page.getByRole('button', { name: /Auto-fill/i }).click();
    await expect(page.locator('#onboarding-hourly-income')).toHaveValue('300');

    await page.getByRole('radio', { name: /Freelancer/i }).click();
    await page.getByRole('button', { name: /Save & Continue/i }).click();

    await page.waitForURL('**/overview');
    expect(patchedProfile).toMatchObject({
      monthly_income: 48000,
      hourly_income: 300,
      persona: 'freelancer',
      goal_active: true,
    });
  });

  test('Goals CRUD: list, create in Sheet, edit in Sheet, delaying checks, screenshots', async ({
    page,
  }) => {
    await seedAuthToken(page);

    const goalsStore = [
      {
        id: 'goal-1',
        title: 'Emergency Fund',
        target_amount: 60000,
        current_amount: 20000,
        monthly_saving: 5000,
        target_date: '2027-08-01',
        is_active: true,
      },
    ];

    await page.route('**/api/goals', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(goalsStore),
        });
        return;
      }
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        const created = { id: 'goal-2', ...body };
        goalsStore.push(created);
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(created),
        });
        return;
      }
      await route.continue();
    });

    await page.route('**/api/goals/*', async (route) => {
      const id = route.request().url().split('/').pop();
      if (route.request().method() === 'PATCH') {
        const body = route.request().postDataJSON();
        const idx = goalsStore.findIndex((g) => g.id === id);
        if (idx >= 0) {
          goalsStore[idx] = { ...goalsStore[idx], ...body };
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(goalsStore[idx]),
          });
          return;
        }
      }
      await route.fulfill({ status: 204, body: '' });
    });

    await page.route('**/api/decisions', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'dec-1',
            amount: 4500,
            category: 'shopping',
            decision: 'REFLECT',
            created_at: new Date().toISOString(),
          },
        ]),
      });
    });

    await page.goto('/goals');
    await expect(
      page.getByRole('heading', { name: 'Savings Goals' })
    ).toBeVisible();
    await expect(
      page.getByText('About 8 months at Rs 5,000 a month')
    ).toBeVisible();
    await expect(
      page.getByText('Recent checks that could delay this goal')
    ).toBeVisible();
    await expect(page.getByText('₹4,500')).toBeVisible();

    await setTheme(page, 'light');
    await page.screenshot({
      path: 'e2e/screenshots/goals-light.png',
      fullPage: true,
    });
    await setTheme(page, 'dark');
    await page.screenshot({
      path: 'e2e/screenshots/goals-dark.png',
      fullPage: true,
    });
    await setTheme(page, 'light');

    // Create new goal in Sheet
    await page.getByRole('button', { name: /New Goal/i }).click();
    await page.fill('#goal-sheet-title', 'Laptop');
    await page.fill('#goal-sheet-target', '80000');
    await page.fill('#goal-sheet-current', '10000');
    await page.fill('#goal-sheet-monthly', '10000');
    await page.getByRole('button', { name: 'Create Goal' }).click();

    await expect(page.getByText('Laptop')).toBeVisible();
    await expect(
      page.getByText('About 7 months at Rs 10,000 a month')
    ).toBeVisible();

    // Edit first goal in Sheet
    await page.getByRole('button', { name: 'Edit' }).first().click();
    await page.fill('#goal-sheet-title', 'Rainy Day Fund');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Rainy Day Fund').first()).toBeVisible();
  });

  test('History: MonthStepper, filters, inline outcome, View reasons Sheet, Export CSV, screenshots', async ({
    page,
  }) => {
    await seedAuthToken(page);

    let lastExportUrl = '';
    let patchedOutcome: Record<string, unknown> | null = null;

    const decisions = [
      {
        id: 'dec-101',
        amount: 6000,
        category: 'shopping',
        decision: 'REFLECT',
        outcome: null,
        reasons: [
          'This expense conflicts with your active savings goal.',
          '6000 INR equals roughly 24 hours of work.',
        ],
        created_at: new Date().toISOString(),
      },
      {
        id: 'dec-102',
        amount: 350,
        category: 'food',
        decision: 'ALLOW',
        outcome: 'proceeded',
        reasons: ['Within your daily micro-spend baseline.'],
        created_at: new Date().toISOString(),
      },
    ];

    await page.route('**/api/decisions?*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(decisions),
      });
    });

    await page.route('**/api/decisions/*', async (route) => {
      if (route.request().method() === 'PATCH') {
        patchedOutcome = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: 'dec-101', ...patchedOutcome }),
        });
        return;
      }
      await route.continue();
    });

    await page.route('**/api/decisions/export*', async (route) => {
      lastExportUrl = route.request().url();
      await route.fulfill({
        status: 200,
        contentType: 'text/csv',
        body: 'id,amount,category,decision,outcome\ndec-101,6000,shopping,REFLECT,\n',
      });
    });

    await page.goto('/history');
    await expect(
      page.getByRole('heading', { name: 'Decision History' })
    ).toBeVisible();
    await expect(page.getByText('₹6,000').first()).toBeVisible();

    await setTheme(page, 'light');
    await page.screenshot({
      path: 'e2e/screenshots/history-light.png',
      fullPage: true,
    });
    await setTheme(page, 'dark');
    await page.screenshot({
      path: 'e2e/screenshots/history-dark.png',
      fullPage: true,
    });
    await setTheme(page, 'light');

    // Filter by verdict REFLECT
    await page.getByLabel('Filter by verdict').click();
    await page.getByRole('option', { name: 'REFLECT' }).click();
    await expect(page.getByText('₹350')).toHaveCount(0);

    // Inline outcome edit
    await page.getByLabel('Outcome for ₹6,000').first().click();
    await page.getByRole('option', { name: 'Delayed' }).click();
    expect(patchedOutcome).toEqual({ outcome: 'delayed' });

    // View reasons Sheet
    await page.getByRole('button', { name: /View reasons/i }).first().click();
    await expect(
      page.getByText('This expense conflicts with your active savings goal.')
    ).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(
      page.getByText('This expense conflicts with your active savings goal.')
    ).toBeHidden();

    // Export CSV
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Export CSV/i }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/clar-decisions-.*\.csv/);
    expect(lastExportUrl).toContain('/api/decisions/export');
  });

  test('Settings: prefill, save profile, export JSON, delete my data dialog, screenshots', async ({
    page,
  }) => {
    await seedAuthToken(page);

    let savedPayload: Record<string, unknown> | null = null;
    let deleteCalled = false;

    await page.route('**/api/profile', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            monthly_income: 50000,
            hourly_income: 313,
            daily_spend_count: 2,
            monthly_micro_spend_total: 1500,
            goal_active: true,
            persona: 'salaried',
          }),
        });
        return;
      }
      if (route.request().method() === 'PATCH') {
        savedPayload = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(savedPayload),
        });
        return;
      }
      await route.continue();
    });

    await page.route('**/api/me/export', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          profile: { monthly_income: 64000, persona: 'family' },
          goals: [],
          decisions: [],
        }),
      });
    });

    await page.route('**/api/me', async (route) => {
      if (route.request().method() === 'DELETE') {
        deleteCalled = true;
        await route.fulfill({ status: 204, body: '' });
        return;
      }
      await route.continue();
    });

    await page.goto('/settings');
    await expect(
      page.getByRole('heading', { name: 'Settings & Privacy' })
    ).toBeVisible();
    await expect(page.locator('#settings-monthly-income')).toHaveValue('50000');

    await setTheme(page, 'light');
    await page.screenshot({
      path: 'e2e/screenshots/settings-light.png',
      fullPage: true,
    });
    await setTheme(page, 'dark');
    await page.screenshot({
      path: 'e2e/screenshots/settings-dark.png',
      fullPage: true,
    });
    await setTheme(page, 'light');

    // Edit income & persona
    await page.fill('#settings-monthly-income', '64000');
    await page.getByRole('button', { name: /Auto-fill/i }).click();
    await expect(page.locator('#settings-hourly-income')).toHaveValue('400');
    await page.getByRole('radio', { name: /Family/i }).click();
    await page.getByRole('button', { name: /Save Settings/i }).click();
    await expect(
      page.getByText(/Profile & tone saved/i)
    ).toBeVisible();
    expect(savedPayload).toMatchObject({
      monthly_income: 64000,
      hourly_income: 400,
      persona: 'family',
    });

    // Export my data
    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Export my data/i }).click(),
    ]);
    expect(jsonDownload.suggestedFilename()).toMatch(/clar-my-data-.*\.json/);

    // Delete my data confirm dialog
    await page.getByRole('button', { name: /Delete my data/i }).click();
    await expect(
      page.getByText(
        'This permanently deletes your profile, goals, checks and outcomes. This cannot be undone.'
      ).nth(1)
    ).toBeVisible();
    await page.getByRole('button', { name: /Yes, delete everything/i }).click();
    await page.waitForURL('**/login');
    expect(deleteCalled).toBe(true);
  });

  test('Data sources: renders gold, FD, festivals, currency with freshness edge bars, screenshots', async ({
    page,
  }) => {
    await page.route('**/api/benchmarks/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          cache_backend: 'memory',
          checked_at: '2026-12-06T09:00:00Z',
          sources: {
            gold: {
              source: 'gold-api.com',
              source_url: 'https://api.gold-api.com/price/XAU/INR',
              fetched_at: '2026-12-06T08:55:00Z',
              cache_state: 'fresh',
            },
            fd: {
              source: 'RBI / Bank FD Reference',
              source_url: 'https://www.rbi.org.in',
              fetched_at: '2026-12-01T00:00:00Z',
              cache_state: 'stale',
            },
            festivals: {
              source: 'calendarific.com',
              source_url: 'https://calendarific.com',
              fetched_at: '2026-12-06T08:00:00Z',
              cache_state: 'fresh',
            },
            frankfurter: {
              enabled: false,
              source: 'frankfurter.app',
              source_url: 'https://api.frankfurter.app/latest?from=USD&to=INR',
              fetched_at: null,
              cache_state: 'unavailable',
            },
          },
        }),
      });
    });

    await page.route('**/api/benchmarks/gold*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          price_per_gram_inr: 7850,
          source: 'gold-api.com',
          source_url: 'https://api.gold-api.com/price/XAU/INR',
          fetched_at: '2026-12-06T08:55:00Z',
          cache_state: 'fresh',
        }),
      });
    });

    await page.route('**/api/benchmarks/fd*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          annual_rate_percent: 7.1,
          years: 1,
          source: 'RBI / Bank FD Reference',
          fetched_at: '2026-12-01T00:00:00Z',
          cache_state: 'stale',
        }),
      });
    });

    await page.route('**/api/benchmarks/festivals*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          festival: 'Christmas (25 Dec)',
          source: 'calendarific.com',
          fetched_at: '2026-12-06T08:00:00Z',
          cache_state: 'fresh',
        }),
      });
    });

    await page.goto('/data-sources');
    await expect(
      page.getByRole('heading', { name: 'Data Sources' })
    ).toBeVisible();
    await expect(
      page.getByText('These never change a verdict. They are context only.')
    ).toBeVisible();
    await expect(page.getByText('₹7850/g (24K spot)')).toBeVisible();
    await expect(page.getByText('7.1% p.a. (1y reference)')).toBeVisible();
    await expect(page.getByText('Christmas (25 Dec)')).toBeVisible();
    await expect(page.getByText('Optional provider disabled')).toBeVisible();

    await expect(page.locator('[data-freshness="fresh"]')).toHaveCount(2);
    await expect(page.locator('[data-freshness="stale"]')).toHaveCount(1);
    await expect(page.locator('[data-freshness="unavailable"]')).toHaveCount(1);

    await setTheme(page, 'light');
    await page.screenshot({
      path: 'e2e/screenshots/data-sources-light.png',
      fullPage: true,
    });
    await setTheme(page, 'dark');
    await page.screenshot({
      path: 'e2e/screenshots/data-sources-dark.png',
      fullPage: true,
    });
  });

  test('404 page renders exact message and Overview / Check buttons', async ({
    page,
  }) => {
    await page.goto('/this-route-does-not-exist-clar');
    await expect(page.getByText("That page doesn't exist.")).toBeVisible();
    await expect(page.getByRole('link', { name: /Overview/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Check/i })).toBeVisible();
  });
});
