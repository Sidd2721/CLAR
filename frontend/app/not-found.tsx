import Link from 'next/link';
import { LayoutDashboard, PlusCircle } from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { IsometricEmptyIllustration } from '@/components/clar/empty-illustration';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen text-foreground flex flex-col">
      <TopBar />
      <main id="main" className="flex-1 container mx-auto px-4 py-16 pb-28 md:pb-16 flex items-center justify-center">
        <div className="glass w-full max-w-md rounded-[22px] p-7 sm:p-8 text-center space-y-5">
          <div className="flex justify-center">
            <IsometricEmptyIllustration variant="orb" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--clarity)]">Error 404</p>
            <h1 className="font-display text-2xl font-bold text-foreground">
              That page does not exist
            </h1>
            <p className="text-sm text-muted-foreground">
              The link may be outdated or the page may have moved.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Button asChild variant="outline" className="flex-1 min-h-[44px] rounded-[12px] bg-card">
              <Link href="/overview">
                <LayoutDashboard className="h-4 w-4 mr-2" aria-hidden="true" />
                Overview
              </Link>
            </Button>
            <LiquidButton asChild className="flex-1 min-h-[44px]">
              <Link href="/check">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Check a spend
              </Link>
            </LiquidButton>
          </div>
        </div>
      </main>
      <BottomBar />
    </div>
  );
}
