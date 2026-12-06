import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const raw =
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
    process.env.GOOGLE_CLIENT_ID ||
    '';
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
