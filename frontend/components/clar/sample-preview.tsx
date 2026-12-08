'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Lock, LogIn } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { LiquidButton } from '@/components/clar/liquid-button';

interface SamplePreviewShellProps {
  nextPath: string;
  ctaLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  children: ReactNode;
}

export function SamplePreviewShell({
  nextPath,
  ctaLabel = 'Sign in to see your data',
  secondaryHref = '/check',
  secondaryLabel = 'Run a guest check',
  children,
}: SamplePreviewShellProps) {
  return (
    <div className="space-y-5">
      <Card
        tier="raised"
        role="region"
        aria-label="Sample preview notice — sign in to save and see your own data"
        className="rounded-[20px] p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3 min-w-0">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--brand-50)] text-[var(--brand-text)]">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-semibold text-ink">
              Sample data. Yours appears after you sign in.
            </p>
            <p className="text-xs text-ink-2 leading-relaxed">
              This preview illustrates what CLAR shows once you save checks or goals to an account.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <LiquidButton asChild size="sm" className="min-h-[42px] px-4">
            <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {ctaLabel}
            </Link>
          </LiquidButton>
          <Link
            href={secondaryHref}
            className="inline-flex items-center min-h-[36px] px-1 text-sm font-medium text-[var(--brand-text)] hover:underline underline-offset-4 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            {secondaryLabel}
          </Link>
        </div>
      </Card>

      <div
        aria-label="Sample preview content"
        className="relative opacity-90 select-none"
      >
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--panel)] px-3 py-1 text-xs font-medium text-ink-2">
          Sample data preview (illustrative only)
        </div>
        <div className="pointer-events-none">{children}</div>
      </div>
    </div>
  );
}
