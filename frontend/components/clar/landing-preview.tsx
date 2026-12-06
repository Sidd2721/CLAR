'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AmountInput } from './amount-input';
import { TimeRibbon } from './time-ribbon';
import { Vessel } from './vessel';
import { LiquidButton } from './liquid-button';
import { useTilt } from '@/hooks/use-tilt';
import { formatINR } from '@/lib/format';

const DEFAULT_MONTHLY_GOAL_SAVING = 5000;
const SAMPLE_FLEX_BUDGET = 15000;

export function LandingPreview({
  onHoursChange,
}: {
  onHoursChange?: (hours: number) => void;
}) {
  const tiltRef = useTilt<HTMLDivElement>(6);
  const [amount, setAmount] = useState<number | null>(4000);
  const [hourlyRate, setHourlyRate] = useState<number>(250);

  const safeAmount = amount && amount > 0 ? amount : 0;
  const safeRate = hourlyRate > 0 ? hourlyRate : 0;
  const hours =
    safeRate > 0 && safeAmount > 0 ? Number((safeAmount / safeRate).toFixed(1)) : 0;
  const goalDelayMonths =
    safeAmount > 0 ? Number((safeAmount / DEFAULT_MONTHLY_GOAL_SAVING).toFixed(1)) : 0;
  const remainingBudget = Math.max(0, SAMPLE_FLEX_BUDGET - safeAmount);
  const remainingPct = Math.max(
    6,
    Math.min(100, Math.round((remainingBudget / SAMPLE_FLEX_BUDGET) * 100))
  );
  const vesselHue =
    safeAmount > SAMPLE_FLEX_BUDGET * 0.66
      ? 'reflect'
      : safeAmount > SAMPLE_FLEX_BUDGET * 0.25
        ? 'warn'
        : 'brand';

  const checkHref = safeAmount > 0 ? `/check?amount=${safeAmount}` : '/check';

  const handleAmountChange = (next: number | null) => {
    setAmount(next);
    if (next && next > 0 && safeRate > 0) {
      onHoursChange?.(Number((next / safeRate).toFixed(1)));
    } else {
      onHoursChange?.(0);
    }
  };

  return (
    <div
      className="glass gborder rounded-[28px] p-5 sm:p-6 space-y-5 shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold font-display text-ink">
            Preview what a spend costs in time
          </h2>
          <p className="text-sm text-ink-2">
            Preview only in your browser. Nothing is saved or sent.
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-line bg-surface/80 px-2.5 py-0.5 text-xs font-medium text-ink-2">
          Preview only
        </span>
      </div>

      <div className="rounded-2xl bg-surface/75 border border-line px-4 py-3 flex items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <span className="block text-xs font-medium text-ink-2">Checked amount</span>
          <span
            className="block font-display text-[32px] sm:text-[38px] font-extrabold leading-none tabular-nums bg-clip-text text-transparent"
            style={{
              backgroundImage: 'var(--grad)',
              color: 'var(--brand)',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {safeAmount > 0 ? formatINR(safeAmount) : '₹0'}
          </span>
          <span className="block text-[11px] text-ink-3 tabular-nums">
            Sample budget left: {formatINR(remainingBudget)} of {formatINR(SAMPLE_FLEX_BUDGET)}
          </span>
        </div>
        <div
          ref={tiltRef}
          className="tilt parallax-prop rounded-2xl p-1"
          style={{ ['--depth' as string]: '0.85' }}
        >
          <Vessel
            level={100}
            ghostLevel={safeAmount > 0 ? remainingPct : 100}
            hue={vesselHue}
            label="Sample budget"
            valueText={`${remainingPct}%`}
            size="sm"
            showLabel={false}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AmountInput
          id="preview-amount"
          label="Purchase amount"
          value={amount}
          onChange={handleAmountChange}
          size="md"
          placeholder="4,000 or 6k"
        />

        <div className="space-y-2">
          <Label htmlFor="preview-hourly" className="text-sm font-medium text-ink">
            Hourly earnings (₹)
          </Label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-2 text-base"
            >
              ₹
            </span>
            <Input
              id="preview-hourly"
              type="number"
              min={1}
              max={100000}
              value={hourlyRate || ''}
              onChange={(e) => {
                const val = Number(e.target.value);
                const nextRate = Number.isFinite(val) && val > 0 ? val : 0;
                setHourlyRate(nextRate);
                if (safeAmount > 0 && nextRate > 0) {
                  onHoursChange?.(Number((safeAmount / nextRate).toFixed(1)));
                }
              }}
              className="h-11 pl-8 rounded-xl tabular-nums bg-surface border-line-strong text-ink"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface/65 p-4 space-y-3">
        {hours > 0 ? (
          <TimeRibbon
            hours={hours}
            hourlyRate={safeRate}
            amount={safeAmount}
            animate={false}
          />
        ) : (
          <p className="text-sm text-ink-2">
            Enter an amount and hourly earnings above ₹0 to see the work-day ribbon.
          </p>
        )}

        <div className="pt-2 border-t border-line space-y-1 tabular-nums">
          <p className="text-sm text-ink">
            {safeAmount > 0
              ? `Pushes a savings goal back ${goalDelayMonths} ${goalDelayMonths === 1 ? 'month' : 'months'}.`
              : 'Enter a purchase amount to see how it affects a monthly savings goal.'}
          </p>
          <p className="text-xs text-ink-2">
            Example saving rate: {formatINR(DEFAULT_MONTHLY_GOAL_SAVING)}/month
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <LiquidButton asChild size="lg" className="flex-1">
          <Link href={checkHref}>Get the full verdict</Link>
        </LiquidButton>
        <Button
          asChild
          variant="outline"
          size="lg"
          className="min-h-[44px] rounded-xl bg-surface/80 border-line-strong text-ink"
        >
          <Link href="/sandbox">Try practice mode</Link>
        </Button>
      </div>
    </div>
  );
}
