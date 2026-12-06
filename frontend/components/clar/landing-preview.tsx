'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AmountInput } from './amount-input';
import { TimeRibbon } from './time-ribbon';
import { formatINR } from '@/lib/format';

const DEFAULT_MONTHLY_GOAL_SAVING = 5000;

export function LandingPreview() {
  const [amount, setAmount] = useState<number | null>(4000);
  const [hourlyRate, setHourlyRate] = useState<number>(250);

  const safeAmount = amount && amount > 0 ? amount : 0;
  const safeRate = hourlyRate > 0 ? hourlyRate : 0;
  const hours = safeRate > 0 && safeAmount > 0 ? Number((safeAmount / safeRate).toFixed(1)) : 0;
  const goalDelayMonths =
    safeAmount > 0 ? Number((safeAmount / DEFAULT_MONTHLY_GOAL_SAVING).toFixed(1)) : 0;

  const checkHref = safeAmount > 0 ? `/check?amount=${safeAmount}` : '/check';

  return (
    <div className="rounded-[16px] border border-border bg-secondary/75 p-3 sm:p-4">
      <div className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold font-display text-foreground">
            Preview what a spend costs in time
          </h2>
          <p className="text-sm text-muted-foreground">
            Instant calculation in your browser. Nothing is saved or sent.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AmountInput
            id="preview-amount"
            label="Purchase amount"
            value={amount}
            onChange={setAmount}
            size="md"
            placeholder="4,000"
          />

          <div className="space-y-2.5">
            <Label htmlFor="preview-hourly" className="text-sm font-medium text-foreground">
              Hourly earnings (Rs)
            </Label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-base"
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
                  setHourlyRate(Number.isFinite(val) && val > 0 ? val : 0);
                }}
                className="h-11 pl-8 rounded-[10px] tabular-nums bg-card border-input"
              />
            </div>
          </div>
        </div>

        <div className="rounded-[12px] border border-border bg-background/70 p-4 space-y-3">
          {hours > 0 ? (
            <TimeRibbon
              hours={hours}
              hourlyRate={safeRate}
              amount={safeAmount}
              animate={false}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Enter an amount and hourly earnings above Rs 0 to see the work-day ribbon.
            </p>
          )}

          <p className="text-sm text-foreground pt-1 border-t border-border tabular-nums">
            {safeAmount > 0
              ? `At ${formatINR(DEFAULT_MONTHLY_GOAL_SAVING)} saved a month, this pushes a savings goal back ${goalDelayMonths} ${goalDelayMonths === 1 ? 'month' : 'months'}.`
              : 'Enter a purchase amount to see how it affects a monthly savings goal.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <Button
            asChild
            size="lg"
            className="flex-1 min-h-[44px] rounded-[10px] bg-primary text-primary-foreground"
          >
            <Link href={checkHref}>
              <span>Get the full verdict</span>
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="min-h-[44px] rounded-[10px] bg-card"
          >
            <Link href="/sandbox">Try practice mode</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
