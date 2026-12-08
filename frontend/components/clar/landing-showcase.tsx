'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TimeRibbon } from './time-ribbon';
import { Vessel } from './vessel';
import { GoldCoin } from './gold-coin';
import { FdCurve } from './fd-curve';
import { formatHours, formatINR } from '@/lib/format';

const EXAMPLE_GOAL_TARGET = 60000;
const EXAMPLE_GOAL_SAVED = 20000;
const EXAMPLE_GOAL_MONTHLY = 5000;
const EXAMPLE_GOLD_INR_PER_GRAM = 10000;

export interface LandingProductShowcaseProps {
  amount?: number | null;
  hourlyRate?: number;
  onHourlyRateChange?: (next: number) => void;
}

export function LandingProductShowcase({
  amount: controlledAmount,
  hourlyRate: controlledHourly,
  onHourlyRateChange,
}: LandingProductShowcaseProps) {
  const [internalHourly, setInternalHourly] = useState<number>(200);
  const [monthlySaving, setMonthlySaving] = useState<number>(EXAMPLE_GOAL_MONTHLY);

  const safeAmount =
    typeof controlledAmount === 'number' && Number.isFinite(controlledAmount) && controlledAmount > 0
      ? controlledAmount
      : 6000;

  const safeRate =
    controlledHourly !== undefined
      ? controlledHourly > 0
        ? controlledHourly
        : 0
      : internalHourly;

  const setHourly = (next: number) => {
    if (controlledHourly === undefined) {
      setInternalHourly(next);
    }
    onHourlyRateChange?.(next);
  };

  const hours = safeRate > 0 ? Number((safeAmount / safeRate).toFixed(1)) : 0;

  const remainingGoal = Math.max(0, EXAMPLE_GOAL_TARGET - EXAMPLE_GOAL_SAVED);
  const monthsNow =
    monthlySaving > 0 ? Number((remainingGoal / monthlySaving).toFixed(1)) : 0;
  const monthsAfter =
    monthlySaving > 0
      ? Number(((remainingGoal + safeAmount) / monthlySaving).toFixed(1))
      : 0;
  const delayMonths = Number(Math.max(0, monthsAfter - monthsNow).toFixed(1));

  const savedPct = Math.round((EXAMPLE_GOAL_SAVED / EXAMPLE_GOAL_TARGET) * 100);
  const afterSpendPct = Math.max(
    0,
    Math.round((Math.max(0, EXAMPLE_GOAL_SAVED - safeAmount) / EXAMPLE_GOAL_TARGET) * 100)
  );

  const goldGrams = Number((safeAmount / EXAMPLE_GOLD_INR_PER_GRAM).toFixed(3));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Awareness: Time Ribbon */}
      <Card tier="raised" className="lg:col-span-5 rounded-[20px] p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-ink">
              Awareness: work hours
            </h3>
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--sunken)] px-2.5 py-0.5 text-xs font-medium text-ink-2">
              Example
            </span>
          </div>
          <p className="text-sm text-ink-2 leading-relaxed">
            Translates {formatINR(safeAmount)} into hours of your time. Drag or step through the day slabs.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="preview-hourly" className="text-xs font-medium text-ink-2">
            Example hourly earnings (₹)
          </Label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-2 text-sm"
            >
              ₹
            </span>
            <Input
              id="preview-hourly"
              type="number"
              min={1}
              max={100000}
              value={safeRate || ''}
              onChange={(e) => {
                const val = Number(e.target.value);
                setHourly(Number.isFinite(val) && val > 0 ? val : 0);
              }}
              className="h-10 pl-8 rounded-[12px] clar-num tabular-nums"
            />
          </div>
        </div>

        <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--sunken)]/60 p-4">
          {hours > 0 ? (
            <TimeRibbon
              hours={hours}
              hourlyRate={safeRate}
              amount={safeAmount}
              animate={false}
            />
          ) : (
            <p className="text-sm text-ink-2">
              Enter an hourly rate above ₹0 to preview {formatHours(0)}.
            </p>
          )}
        </div>
      </Card>

      {/* Alignment: Goal Vessel */}
      <Card tier="raised" className="lg:col-span-3 rounded-[20px] p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-ink">
              Alignment: goal shift
            </h3>
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--sunken)] px-2.5 py-0.5 text-xs font-medium text-ink-2">
              Example
            </span>
          </div>
          <p className="text-sm text-ink-2 leading-relaxed">
            Goal of {formatINR(EXAMPLE_GOAL_TARGET)} with {formatINR(EXAMPLE_GOAL_SAVED)} saved.
          </p>
        </div>

        <div className="flex flex-col items-center justify-center py-2">
          <Vessel
            level={savedPct}
            ghostLevel={afterSpendPct}
            hue="brand"
            label="Example goal"
            savedAmount={EXAMPLE_GOAL_SAVED}
            targetAmount={EXAMPLE_GOAL_TARGET}
            valueText={`${savedPct}%`}
            size="md"
          />
        </div>

        <div className="space-y-2 pt-2 border-t border-[var(--hairline)]">
          <div className="flex items-center justify-between gap-2 text-xs text-ink-2">
            <label htmlFor="demo-monthly-saving" className="font-medium">
              Example monthly saving
            </label>
            <span className="clar-num tabular-nums font-semibold text-ink">
              {formatINR(monthlySaving)}/mo
            </span>
          </div>
          <input
            id="demo-monthly-saving"
            type="range"
            min={2000}
            max={15000}
            step={1000}
            value={monthlySaving}
            onChange={(e) => setMonthlySaving(Number(e.target.value))}
            aria-label="Example monthly saving amount"
            className="w-full accent-[var(--brand-btn)]"
          />
          <p className="text-xs text-ink-2 clar-num tabular-nums">
            Timeline moves from {monthsNow} to {monthsAfter} months (+{delayMonths} mo).
          </p>
        </div>
      </Card>

      {/* Alternatives: Gold Coin + FD Curve */}
      <Card tier="raised" className="lg:col-span-4 rounded-[20px] p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-ink">
              Alternatives: reference
            </h3>
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--sunken)] px-2.5 py-0.5 text-xs font-medium text-ink-2">
              Example
            </span>
          </div>
          <p className="text-sm text-ink-2 leading-relaxed">
            Shown for perspective only. Reference rates carry zero verdict weight.
          </p>
        </div>

        <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--sunken)]/60 p-3.5">
          <GoldCoin
            grams={goldGrams}
            inrPerGram={EXAMPLE_GOLD_INR_PER_GRAM}
            size="sm"
            tilt
          />
        </div>

        <FdCurve
          amount={safeAmount}
          height={150}
          compact
          title="Example FD compounding (6.5% p.a.)"
        />
      </Card>
    </div>
  );
}
