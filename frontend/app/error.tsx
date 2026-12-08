'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Check, Copy, LayoutDashboard, RefreshCw } from 'lucide-react';
import { PageShell } from '@/components/page-shell';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Card, CardContent } from '@/components/ui/card';
import { getDiagnosticsBuffer } from '@/lib/api/client';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = 'Error — CLAR';
    console.error('CLAR route error:', error?.digest || 'Unknown error');
  }, [error]);

  const handleReload = () => {
    reset();
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  const handleCopyDiag = async () => {
    try {
      const payload = {
        digest: error?.digest ?? null,
        route: typeof window !== 'undefined' ? window.location.pathname : null,
        events: getDiagnosticsBuffer(),
      };
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard may be unavailable
    }
  };

  return (
    <PageShell
      title="Something went wrong"
      subtitle="Your saved checks and goals are safe. Reload this page or return to your overview."
      width="max-w-[760px]"
    >
      <div className="flex justify-center py-6">
        <Card tier="glass" className="w-full max-w-md text-center">
          <CardContent className="space-y-5 pt-2">
            <div className="mx-auto w-12 h-12 rounded-full bg-[var(--verdict-reflect-tint)] border border-[var(--verdict-reflect-line)] flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-[var(--verdict-reflect)]" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                Could not display this view
              </h2>
              <p className="text-sm text-[var(--ink-2)] leading-relaxed">
                Reload the page to try again, or copy non-identifying diagnostics.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <LiquidButton onClick={handleReload} className="flex-1 min-h-[44px]">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Reload
              </LiquidButton>
              <LiquidButton
                type="button"
                liquidTone="surface"
                onClick={handleCopyDiag}
                className="flex-1 min-h-[44px]"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[var(--verdict-allow)]" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy diagnostics'}
              </LiquidButton>
            </div>
            <div className="pt-1">
              <Link
                href="/overview"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-text)] hover:underline"
              >
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                Go to overview
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
