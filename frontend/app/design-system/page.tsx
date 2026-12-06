'use client';

import { notFound } from 'next/navigation';
import { Activity, PauseCircle, Sparkles } from 'lucide-react';

import { PageShell } from '@/components/page-shell';
import { TimeRibbon } from '@/components/clar/time-ribbon';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { VerdictOrb, IsometricSlabs } from '@/components/clar/verdict-orb';
import { CoinTower } from '@/components/clar/coin-tower';
import { StatTile } from '@/components/clar/stat-tile';
import { EmptyState } from '@/components/clar/empty-state';
import { usePalette, type ClarPalette } from '@/components/providers';
import { Button } from '@/components/ui/button';

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  const { palette, setPalette } = usePalette();
  const palettes: ClarPalette[] = ['indigo-night', 'ocean-ink', 'violet-dusk'];

  return (
    <PageShell
      title="Midnight Clarity design system"
      subtitle="Internal component and palette reference. Not indexed or served in production."
    >
      <section className="glass rounded-[20px] p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="font-display text-lg font-semibold">Palettes</h2>
          <div className="flex flex-wrap gap-2">
            {palettes.map((p) => (
              <Button
                key={p}
                type="button"
                variant={palette === p ? 'default' : 'outline'}
                onClick={() => setPalette(p)}
                className="rounded-[10px]"
              >
                {p}
              </Button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-[12px] p-3 border border-border bg-card">bg-card surface</div>
          <div className="rounded-[12px] p-3 glass">glass surface</div>
          <div className="rounded-[12px] p-3 raised">raised surface</div>
          <div className="rounded-[12px] p-3 border border-border bg-[var(--clarity)] text-white">
            clarity accent
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatTile
          icon={Activity}
          label="Sample stat tile"
          value={24}
          format={(n) => `${Math.round(n)}`}
          note="Tabular numeral ticker"
        />
        <StatTile
          icon={PauseCircle}
          label="Pause discipline"
          value={58}
          format={(n) => `${Math.round(n)}%`}
          note="Clarity tinted tile"
        />
        <StatTile
          icon={Sparkles}
          label="Work time"
          value={4200}
          format={(n) => `₹${Math.round(n)}`}
          note="Rupee formatted tile"
        />
      </section>

      <section className="glass rounded-[20px] p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold">Verdicts, slabs & ribbons</h2>
        <div className="flex flex-wrap items-center gap-6">
          <VerdictOrb verdict="ALLOW" />
          <VerdictOrb verdict="WARN" />
          <VerdictOrb verdict="REFLECT" />
          <IsometricSlabs hours={16.5} />
          <CoinTower saved={48000} target={100000} />
        </div>
        <div className="flex flex-wrap gap-3">
          <VerdictBadge verdict="ALLOW" />
          <VerdictBadge verdict="WARN" />
          <VerdictBadge verdict="REFLECT" />
        </div>
        <TimeRibbon hours={16.5} hourlyRate={250} amount={4125} />
      </section>

      <EmptyState
        illustration="coins"
        title="Empty state illustration specimen"
        description="Calm isometric SVG illustration paired with a tactile gradient CTA."
        actionLabel="Open check flow"
        actionHref="/check"
      />
    </PageShell>
  );
}
