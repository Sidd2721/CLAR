import crypto from 'crypto';
import { expect, type Page } from '@playwright/test';

export const E2E_JWT_SECRET =
  process.env.JWT_SECRET_KEY || 'test-secret-key-for-e2e-only';

export const ALL_CATEGORIES = [
  'food',
  'shopping',
  'travel',
  'entertainment',
  'utilities',
  'other',
  'transport',
  'health',
] as const;

export const CATEGORY_LABELS: Record<(typeof ALL_CATEGORIES)[number], string> = {
  food: 'Food & Dining',
  shopping: 'Shopping',
  travel: 'Travel',
  entertainment: 'Entertainment',
  utilities: 'Utilities & Bills',
  other: 'Other',
  transport: 'Transportation',
  health: 'Health & Wellness',
};

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

export function deterministicUuid(seed: string): string {
  const hex = crypto.createHash('sha256').update(seed).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function createDevJwt(
  email: string,
  opts?: { sub?: string; expiresInSeconds?: number }
): string {
  const now = Math.floor(Date.now() / 1000);
  const sub = opts?.sub || deterministicUuid(email.trim().toLowerCase());
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub,
      email: email.trim().toLowerCase(),
      iss: 'clar',
      aud: 'clar-api',
      iat: now,
      exp: now + (opts?.expiresInSeconds ?? 1800),
    })
  );
  const signingInput = `${header}.${payload}`;
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', E2E_JWT_SECRET).update(signingInput).digest()
  );
  return `${signingInput}.${signature}`;
}

export async function signInWithQuickLogin(
  page: Page,
  email = 'e2e-user@clar.local'
): Promise<void> {
  await page.goto('/login');
  await page.fill('#quick-email', email);
  await page.getByRole('button', { name: /Continue in 1 Click/i }).click();
  await page.waitForURL('**/dashboard');
  await expect(page.getByText('Awareness Dashboard')).toBeVisible();
}

export async function apiLoginAndGetToken(
  page: Page,
  email: string
): Promise<string> {
  const devToken = createDevJwt(email);
  const res = await page.request.post('/api/auth/login', {
    data: { token: devToken },
  });
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as { access_token: string };
  return body.access_token;
}
