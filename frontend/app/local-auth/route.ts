import { NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

function readJwtSecretFromEnvFile(): string | null {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '..', '.env'),
  ];

  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const raw = fs.readFileSync(filePath, 'utf8');
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        if (key === 'JWT_SECRET_KEY') {
          const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
          if (val) return val;
        }
      }
    } catch {
      // Ignore unreadable env files
    }
  }
  return null;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function deterministicUuid(seed: string): string {
  const hex = crypto.createHash('sha256').update(seed).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_APP_ENV === 'production') {
    return NextResponse.json(
      { detail: 'Quick login is disabled in production.' },
      { status: 403 }
    );
  }

  const secret = process.env.JWT_SECRET_KEY || readJwtSecretFromEnvFile();
  if (!secret) {
    return NextResponse.json(
      {
        detail:
          'JWT_SECRET_KEY is not configured in .env. Paste a test token manually or set JWT_SECRET_KEY.',
      },
      { status: 503 }
    );
  }

  let email = 'demo@clar.local';
  try {
    const body = (await request.json()) as { email?: string };
    if (body?.email && typeof body.email === 'string' && body.email.trim()) {
      email = body.email.trim().toLowerCase().slice(0, 120);
    }
  } catch {
    // Default email is fine when no JSON body is supplied
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: deterministicUuid(email),
      email,
      iss: 'clar',
      aud: 'clar-api',
      iat: now,
      exp: now + 30 * 60,
    })
  );

  const signingInput = `${header}.${payload}`;
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(signingInput).digest()
  );

  return NextResponse.json({
    access_token: `${signingInput}.${signature}`,
    token_type: 'bearer',
    email,
  });
}
