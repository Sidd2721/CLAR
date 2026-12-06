import { expect, type Page } from '@playwright/test';

export const ALL_CATEGORIES = [
  'food',
  'shopping',
  'travel',
  'entertainment',
  'utilities',
  'transport',
  'health',
  'other',
  'rent',
  'groceries',
  'education',
] as const;

export const VERDICT_LABELS: Record<'ALLOW' | 'WARN' | 'REFLECT', string> = {
  ALLOW: 'Looks fine',
  WARN: 'Think twice',
  REFLECT: 'Pause and reconsider',
};

const DEFAULT_E2E_PASSWORD = 'ClarTestPassword!123';

export async function apiLoginAndGetToken(
  page: Page,
  email: string,
  password = DEFAULT_E2E_PASSWORD,
  name = 'CLAR Tester'
): Promise<string> {
  const loginRes = await page.request.post('/api/auth/login', {
    data: { email, password },
  });
  if (loginRes.ok()) {
    const body = (await loginRes.json()) as { token: string };
    return body.token;
  }

  const regRes = await page.request.post('/api/auth/register', {
    data: { email, password, name },
  });
  expect(regRes.ok()).toBeTruthy();
  const body = (await regRes.json()) as { token: string };
  return body.token;
}

export async function signInWithQuickLogin(
  page: Page,
  email = `e2e-user-${Date.now()}@clar.local`,
  expectedPath: '**/overview' | '**/check' = '**/overview'
): Promise<void> {
  await apiLoginAndGetToken(page, email, DEFAULT_E2E_PASSWORD);
  await page.goto('/login');
  await page.fill('#auth-email', email);
  await page.fill('#auth-password', DEFAULT_E2E_PASSWORD);
  await page.getByRole('button', { name: /Sign in with email/i }).click();
  await page.waitForURL(expectedPath);
  if (expectedPath === '**/overview') {
    await expect(page.getByRole('heading', { name: /Your overview/i })).toBeVisible();
  }
}

export async function signInViaUiRegister(
  page: Page,
  email: string,
  expectedPath: '**/overview' | '**/check' = '**/overview'
): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Create account' }).first().click();
  await page.fill('#auth-email', email);
  await page.fill('#auth-password', DEFAULT_E2E_PASSWORD);
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(expectedPath);
}

export async function signInAsGuestUi(
  page: Page,
  expectedPath: '**/overview' | '**/check' = '**/overview'
): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: /Continue as guest/i }).click();
  await page.waitForURL(expectedPath);
}
