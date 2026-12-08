import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function readEnvFallback(keys: string[]): string {
  const candidates = [
    path.resolve(process.cwd(), '.env.local'),
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '..', '.env'),
  ];
  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
      for (const key of keys) {
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line || line.startsWith('#') || !line.includes('=')) continue;
          const eq = line.indexOf('=');
          const k = line.slice(0, eq).trim();
          if (k !== key) continue;
          const v = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
          if (v) return v;
        }
      }
    } catch {
      // Ignore unreadable env files
    }
  }
  return '';
}

export async function GET() {
  const raw =
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
    process.env.GOOGLE_CLIENT_ID ||
    readEnvFallback(['NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_ID']);
  const trimmed = raw.trim();
  const isValid =
    Boolean(trimmed) &&
    trimmed !== 'dummy' &&
    !trimmed.includes('your-google-client-id');

  return NextResponse.json(
    {
      googleClientId: isValid ? trimmed : '',
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
