'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Check, Copy, RefreshCw } from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { Button } from '@/components/ui/button';
import { getDiagnosticsBuffer } from '@/lib/api/client';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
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
    <div className="min-h-screen text-foreground flex flex-col">
      <TopBar />
      <main id="main" className="flex-1 container mx-auto px-4 py-16 flex items-center justify-center">
        <div className="glass w-full max-w-md rounded-[22px] p-7 sm:p-8 text-center space-y-5">
          <div className="mx-auto w-12 h-12 rounded-full bg-[var(--reflect-bg)] border border-[var(--reflect-line)] flex items-center justify-center">
            <AlertCircle className="h-6 w-6 text-[var(--reflect)]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold text-foreground">
              Something went wrong on our side
            </h1>
            <p className="text-sm text-muted-foreground">
              Your data is safe. Reload the page to continue.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={handleReload} className="btn-primary flex-1 min-h-[44px] rounded-[12px]">
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              Reload
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleCopyDiag}
              className="flex-1 min-h-[44px] rounded-[12px] bg-card"
            >
              {copied ? (
                <Check className="mr-2 h-4 w-4 text-[var(--verdict-allow)]" aria-hidden="true" />
              ) : (
                <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy diagnostics'}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
