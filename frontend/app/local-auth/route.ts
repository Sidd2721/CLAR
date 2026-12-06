import { NextResponse } from 'next/server';
import crypto from 'crypto';

function devPasswordForEmail(email: string): string {
  const hash = crypto.createHash('sha256').update(`clar-local-dev:${email}`).digest('hex');
  return `ClarDev#${hash.slice(0, 16)}`;
}

export async function POST(request: Request) {
  const isProd =
    process.env.NODE_ENV === 'production' ||
    process.env.NEXT_PUBLIC_APP_ENV === 'production';

  if (isProd) {
    return NextResponse.json(
      { detail: 'Not found.' },
      { status: 404 }
    );
  }

  let email = 'demo@clar.local';
  let name = 'Demo User';
  try {
    const body = (await request.json()) as { email?: string; name?: string };
    if (body?.email && typeof body.email === 'string' && body.email.trim()) {
      email = body.email.trim().toLowerCase().slice(0, 120);
    }
    if (body?.name && typeof body.name === 'string' && body.name.trim()) {
      name = body.name.trim().slice(0, 80);
    }
  } catch {
    // Default email is fine when no JSON body is supplied
  }

  const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:8000';
  const password = devPasswordForEmail(email);

  try {
    const loginRes = await fetch(`${backendUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (loginRes.ok) {
      const data = (await loginRes.json()) as {
        token: string;
        user_id: string;
        email?: string | null;
        name?: string | null;
      };
      return NextResponse.json({
        token: data.token,
        access_token: data.token,
        user_id: data.user_id,
        email: data.email || email,
        name: data.name || name,
      });
    }

    const regRes = await fetch(`${backendUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    });

    if (regRes.ok) {
      const data = (await regRes.json()) as {
        token: string;
        user_id: string;
        email?: string | null;
        name?: string | null;
      };
      return NextResponse.json({
        token: data.token,
        access_token: data.token,
        user_id: data.user_id,
        email: data.email || email,
        name: data.name || name,
      });
    }

    const errText = await regRes.text().catch(() => 'Authentication failed');
    return NextResponse.json(
      { detail: errText || 'Could not create or sign into local test account.' },
      { status: regRes.status >= 400 ? regRes.status : 502 }
    );
  } catch {
    return NextResponse.json(
      { detail: 'Backend API is unreachable on port 8000.' },
      { status: 503 }
    );
  }
}
