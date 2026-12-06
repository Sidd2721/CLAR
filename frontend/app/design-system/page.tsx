'use client';

import { useState } from 'react';
import {
  Activity,
  Check,
  Loader2,
  Moon,
  PauseCircle,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useTheme } from 'next-themes';

import { PageShell } from '@/components/page-shell';
import { TimeRibbon } from '@/components/clar/time-ribbon';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { VerdictOrb, IsometricSlabs } from '@/components/clar/verdict-orb';
import { CoinTower } from '@/components/clar/coin-tower';
import { StatTile } from '@/components/clar/stat-tile';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { Banner } from '@/components/clar/banner';
import { ProgressBar } from '@/components/clar/progress-bar';
import { Skeleton } from '@/components/clar/skeleton';
import { Vessel } from '@/components/clar/vessel';
import { LiquidButton } from '@/components/clar/liquid-button';
import { GooShapeAccent } from '@/components/clar/liquid-goo';
import { usePalette, type ClarPalette } from '@/components/providers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

const PALETTES: Array<{ id: ClarPalette; label: string; swatches: [string, string, string] }> = [
  { id: 'indigo-night', label: 'Indigo Night', swatches: ['#4F46E5', '#38BDF8', '#14B8A6'] },
  { id: 'ocean-ink', label: 'Ocean Ink', swatches: ['#0E7490', '#3B82F6', '#6366F1'] },
  { id: 'violet-dusk', label: 'Violet Dusk', swatches: ['#7C3AED', '#6366F1', '#38BDF8'] },
];

export default function DesignSystemPage() {
  const { palette, setPalette } = usePalette();
  const { resolvedTheme, setTheme } = useTheme();
  const [chipVal, setChipVal] = useState<'a' | 'b'>('a');
  const [toggleOn, setToggleOn] = useState(true);
  const [vesselLevel, setVesselLevel] = useState(68);
  const [sliderVal, setSliderVal] = useState(62);

  return (
    <PageShell
      title="Liquid Clarity design system"
      subtitle="Visual test bed for palettes, depth ladder, typography, and component states (disallowed in robots.txt)."
    >
      {/* 1. Palettes & Theme Controls */}
      <section className="raised rounded-[20px] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Palettes & themes
            </h2>
            <p className="text-xs text-ink-2">
              Three palettes side-by-side with live theme toggle.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="min-h-[40px] rounded-xl border-[var(--control-border)] bg-surface"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="mr-2 h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            {resolvedTheme === 'dark' ? 'Switch to light' : 'Switch to dark'}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PALETTES.map((p) => {
            const active = palette === p.id;
            return (
              <div
                key={p.id}
                data-palette={p.id}
                className={cn(
                  'rounded-2xl border p-4 space-y-3 bg-[var(--panel)] text-[var(--ink)] transition-colors',
                  active ? 'border-2 border-[var(--brand)]' : 'border-[var(--control-border)]'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold">{p.label}</span>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {p.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-3.5 w-3.5 rounded-full border border-white/30"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="h-3 rounded-full" style={{ background: 'var(--liquid)' }} />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-[var(--ink-2)]">Sample ink-2 copy</span>
                  <button
                    type="button"
                    onClick={() => setPalette(p.id)}
                    aria-pressed={active}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--control-border)] px-2.5 py-1 text-xs font-medium bg-[var(--sunken)]"
                  >
                    {active && <Check className="h-3 w-3 text-[var(--brand-text)]" aria-hidden="true" />}
                    {active ? 'Active' : 'Preview'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Depth Ladder & Typography + Rupee Glyph Check */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="raised rounded-[20px] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-ink">Depth ladder</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl p-3 border border-[var(--control-border)] bg-[var(--sunken)] text-ink">
              sunken
            </div>
            <div className="rounded-xl p-3 border border-[var(--control-border)] bg-[var(--canvas)] text-ink">
              canvas
            </div>
            <div className="rounded-xl p-3 border border-[var(--control-border)] bg-[var(--panel)] text-ink">
              panel
            </div>
            <div className="rounded-xl p-3 raised text-ink">raised</div>
            <div className="rounded-xl p-3 glass text-ink">glass</div>
            <div className="rounded-xl p-3 bg-[var(--brand)] text-[var(--on-brand)] font-semibold">
              brand fill
            </div>
          </div>
        </div>

        <div className="raised rounded-[20px] p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-ink">
            Type scale & ₹ glyph specimen
          </h2>
          <p className="font-display text-[36px] font-extrabold leading-tight text-ink tabular-nums">
            ₹2,500 = 10 work hours
          </p>
          <p className="text-base text-ink-2 tabular-nums">
            Body copy (Inter, tabular-nums): ₹1,50,000 target • 3.3% of flexible budget •{' '}
            <span className="font-semibold" style={{ color: 'var(--gold-text)' }}>
              0.600 g gold
            </span>
          </p>
        </div>
      </section>

      {/* 3. Component States Matrix */}
      <section className="raised rounded-[20px] p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-ink">
          Controls & interactive states
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button className="btn-primary">Default primary</Button>
          <Button variant="outline" className="border-[var(--control-border)] bg-surface">
            Secondary
          </Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Danger</Button>
          <Button disabled className="btn-primary">
            Disabled
          </Button>
          <Button disabled className="btn-primary">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Loading
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="space-y-1.5">
            <Label htmlFor="ds-input">Default input</Label>
            <Input
              id="ds-input"
              defaultValue="6,000"
              className="h-11 rounded-xl border-[var(--control-border)] tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ds-err">Error input</Label>
            <Input
              id="ds-err"
              defaultValue="0"
              aria-invalid="true"
              className="h-11 rounded-xl border-[var(--reflect)] tabular-nums"
            />
            <p className="text-xs font-medium text-[var(--reflect)]">
              Enter an amount of at least ₹1.
            </p>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[var(--control-border)] bg-surface px-4 py-2.5">
            <div className="flex items-center gap-2">
              {(['a', 'b'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setChipVal(k)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium border',
                    chipVal === k
                      ? 'border-[var(--brand)] bg-[var(--brand-50)] text-[var(--brand-text)]'
                      : 'border-[var(--control-border)] text-ink-2'
                  )}
                >
                  {chipVal === k && <Check className="h-3 w-3" aria-hidden="true" />}
                  {k === 'a' ? '₹1,000' : '₹2,500'}
                </button>
              ))}
            </div>
            <Switch
              aria-label="Design system switch specimen"
              checked={toggleOn}
              onCheckedChange={setToggleOn}
            />
          </div>
        </div>
      </section>

      {/* 4. Signature Stat Tiles, Verdicts & Vessels */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatTile
          icon={Activity}
          label="Checks run"
          value={24}
          format={(n) => `${Math.round(n)}`}
          note="Tabular numeral ticker"
        />
        <StatTile
          icon={PauseCircle}
          label="Pause rate"
          value={3.3}
          format={(n) => `${n.toFixed(1)}%`}
          note="formatPct precision"
          tone="clarity"
        />
        <StatTile
          icon={Sparkles}
          label="Work time"
          value={4200}
          format={(n) => formatINR(Math.round(n))}
          note="Rupee formatted tile"
        />
      </section>

      {/* 4b. Gate 3 Liquid Primitives (L1 Vessel, L3 LiquidButton, L6 Controls) */}
      <section className="raised rounded-[20px] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Liquid primitives (L1, L3, L6)
            </h2>
            <p className="text-xs text-ink-2">
              SVG vessels with doubled wave paths & meniscus, radial pointer-entry buttons, liquid slider & switch stretch.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--control-border)] bg-[var(--sunken)] px-3 py-1 text-xs text-ink-2">
            <span>Goo accent:</span>
            <GooShapeAccent active={toggleOn} />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 justify-items-center">
          <Vessel
            level={vesselLevel}
            ghostLevel={Math.max(12, vesselLevel - 18)}
            hue="brand"
            label="Budget drain"
            valueText={`${vesselLevel}%`}
            size="sm"
          />
          <Vessel
            level={54}
            ghostLevel={78}
            hue="teal"
            label="Goal boost"
            valueText="54%"
            size="sm"
          />
          <Vessel level={82} hue="allow" label="Looks fine" valueText="82%" size="sm" />
          <Vessel level={48} hue="warn" label="Think twice" valueText="48%" size="sm" />
          <Vessel level={24} hue="reflect" label="Pause" valueText="24%" size="sm" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center pt-2 border-t border-[var(--hairline)]">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink">Liquid slider track & vessel level</span>
              <span className="tabular-nums text-ink-2">{sliderVal}%</span>
            </div>
            <Slider
              aria-label="Liquid slider specimen"
              min={10}
              max={95}
              step={1}
              value={[sliderVal]}
              onValueChange={([v]) => {
                const next = v ?? 62;
                setSliderVal(next);
                setVesselLevel(next);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <LiquidButton type="button">Liquid primary</LiquidButton>
            <LiquidButton type="button" liquidTone="surface">
              Liquid surface
            </LiquidButton>
            <LiquidButton type="button" disabled>
              Disabled
            </LiquidButton>
          </div>
        </div>
      </section>

      <section className="glass rounded-[20px] p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-ink">Verdicts, slabs & ribbons</h2>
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
        <ProgressBar
          label="Goal progress specimen"
          value={48000}
          max={100000}
          ghostValue={6000}
          valueLabel="₹48,000 of ₹1,00,000"
          ghostLabel="Sample ₹6,000 purchase effect"
        />
        <TimeRibbon hours={16.5} hourlyRate={250} amount={4125} />
      </section>

      {/* 5. Feedback States */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-4">
          <Banner variant="info" title="Info banner specimen">
            Calm supportive explanation without tracking or nagging.
          </Banner>
          <Skeleton variant="panel" className="h-28" />
          <ErrorState message="Could not reach the server. Try again." onRetry={() => {}} />
        </div>
        <EmptyState
          illustration="coins"
          title="Empty state illustration specimen"
          description="Calm isometric SVG illustration paired with a tactile gradient CTA."
          actionLabel="Open check flow"
          actionHref="/check"
        />
      </section>
    </PageShell>
  );
}
