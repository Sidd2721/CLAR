import Link from 'next/link';
import { LayoutDashboard, PlusCircle } from 'lucide-react';
import { PageShell } from '@/components/page-shell';
import { IsometricEmptyIllustration } from '@/components/clar/empty-illustration';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Card, CardContent } from '@/components/ui/card';

export default function NotFound() {
  return (
    <PageShell
      title="Page not found"
      subtitle="The link may be outdated or the page may have moved."
      width="max-w-[760px]"
    >
      <div className="flex justify-center py-6">
        <Card tier="glass" className="w-full max-w-md text-center">
          <CardContent className="space-y-5 pt-2">
            <div className="flex justify-center">
              <IsometricEmptyIllustration variant="orb" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--brand-text)]">Error 404</p>
              <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                That page does not exist
              </h2>
              <p className="text-sm text-[var(--ink-2)] leading-relaxed">
                Return to your overview or run a new spend check.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <LiquidButton
                asChild
                liquidTone="surface"
                className="flex-1 min-h-[44px]"
              >
                <Link href="/overview">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Overview
                </Link>
              </LiquidButton>
              <LiquidButton asChild className="flex-1 min-h-[44px]">
                <Link href="/check">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  Check a spend
                </Link>
              </LiquidButton>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
