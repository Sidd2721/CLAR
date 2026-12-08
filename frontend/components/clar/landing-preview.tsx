'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { AmountInput } from './amount-input';
import { CategoryTiles } from './category-tiles';
import { LiquidButton } from './liquid-button';
import { VerdictOrb } from './verdict-orb';
import { VerdictBadge } from './verdict-badge';
import { Banner, type ClarNoticeKind } from './banner';
import { Ticker } from './ticker';
import {
  APIError,
  simulateGuest,
  type Category,
  type SimulateResponse,
} from '@/lib/api/client';
import {
  CANONICAL_CATEGORIES,
  ESSENTIAL_CATEGORIES,
  formatHours,
  formatINR,
} from '@/lib/format';

const QUICK_CATEGORIES: Category[] = [
  'food',
  'shopping',
  'travel',
  'rent',
  'groceries',
  'health',
];

const EXAMPLE_INCOME = 32000;
const EXAMPLE_HOURLY = 200;
const EXAMPLE_GOAL_TARGET = 60000;
const EXAMPLE_GOAL_SAVED = 20000;
const EXAMPLE_GOAL_MONTHLY = 5000;

export interface LandingPreviewProps {
  amount?: number | null;
  onAmountChange?: (next: number | null) => void;
  hourlyRate?: number;
}

export function LandingPreview({
  amount: controlledAmount,
  onAmountChange,
  hourlyRate = EXAMPLE_HOURLY,
}: LandingPreviewProps) {
  const [internalAmount, setInternalAmount] = useState<number | null>(6000);
  const [category, setCategory] = useState<Category>('shopping');
  const [showAllCategories, setShowAllCategories] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [guestResult, setGuestResult] = useState<SimulateResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<ClarNoticeKind | null>(null);

  const amount = controlledAmount !== undefined ? controlledAmount : internalAmount;
  const safeAmount = amount && amount > 0 ? amount : 0;
  const safeHourly = hourlyRate > 0 ? hourlyRate : EXAMPLE_HOURLY;

  const setAmount = (next: number | null) => {
    if (controlledAmount === undefined) {
      setInternalAmount(next);
    }
    onAmountChange?.(next);
    if (guestResult) {
      setGuestResult(null);
    }
    if (errorMsg) {
      setErrorMsg(null);
      setErrorKind(null);
    }
  };

  const handleQuickCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (safeAmount <= 0 || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    setErrorKind(null);

    try {
      const response = await simulateGuest({
        amount: safeAmount,
        category,
        is_essential: ESSENTIAL_CATEGORIES.includes(category),
        monthly_income: EXAMPLE_INCOME,
        hourly_earnings: safeHourly,
        discretionary_budget: 10000,
        goal_title: 'Emergency fund',
        goal_target: EXAMPLE_GOAL_TARGET,
        goal_saved: EXAMPLE_GOAL_SAVED,
        goal_monthly: EXAMPLE_GOAL_MONTHLY,
      });
      setGuestResult(response);
    } catch (err) {
      if (err instanceof APIError && err.kind === 'rate_limit') {
        setErrorKind('rate_limit');
        setErrorMsg(err.message);
      } else if (err instanceof APIError && err.status === 422) {
        setErrorKind('validation');
        setErrorMsg(err.message);
      } else {
        setErrorKind('server');
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Could not run the check right now. Try again in a moment.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const checkHref = safeAmount > 0 ? `/check?amount=${safeAmount}` : '/check';

  return (
    <Card tier="glass" glassTier="a" className="rounded-[28px] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-ink">
            Quick guest check
          </h2>
          <p className="text-xs text-ink-2">
            No sign-up and nothing saved. Uses example income ({formatINR(EXAMPLE_INCOME)}/mo,{' '}
            {formatINR(safeHourly)}/hr).
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--panel)]/85 px-2.5 py-0.5 text-xs font-medium text-ink-2">
          Example profile
        </span>
      </div>

      <form onSubmit={handleQuickCheck} className="space-y-4">
        <AmountInput
          id="preview-amount"
          label="Purchase amount"
          value={amount}
          onChange={setAmount}
          size="lg"
          placeholder="6,000 or 6k"
          quickChips={[500, 2500, 6000, 15000]}
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink">Category</span>
            <button
              type="button"
              onClick={() => setShowAllCategories((prev) => !prev)}
              className="text-xs font-medium text-[var(--brand-text)] hover:underline rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              {showAllCategories ? 'Show fewer' : 'All 11 categories'}
            </button>
          </div>
          <CategoryTiles
            label=""
            value={category}
            onChange={(nextCat) => {
              setCategory(nextCat);
              if (guestResult) setGuestResult(null);
            }}
            categories={showAllCategories ? CANONICAL_CATEGORIES : QUICK_CATEGORIES}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <LiquidButton
            type="submit"
            size="lg"
            loading={submitting}
            disabled={safeAmount <= 0 || submitting}
            disabledReason={
              safeAmount <= 0 ? 'Enter an amount above ₹0 to check.' : undefined
            }
            className="flex-1 min-h-[48px]"
          >
            Check this spend
          </LiquidButton>
          <Link
            href={checkHref}
            className="inline-flex items-center justify-center min-h-[48px] px-4 rounded-[12px] border border-[var(--input-border)] bg-[var(--panel)]/80 text-sm font-medium text-ink hover:bg-[var(--sunken)]/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            Use my own numbers
          </Link>
        </div>
      </form>

      {errorMsg && (
        <Banner kind={errorKind ?? 'server'} title={errorKind === 'rate_limit' ? 'Check limit reached' : 'Could not run check'}>
          {errorMsg}
        </Banner>
      )}

      {guestResult && (
        <div
          role="region"
          aria-live="polite"
          aria-label="Quick check result"
          className="rounded-[20px] border border-[var(--hairline)] bg-[var(--panel)]/90 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="shrink-0">
              <VerdictOrb verdict={guestResult.verdict} size="sm" showLabel={false} />
            </div>

            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <VerdictBadge verdict={guestResult.verdict} size="md" />
                <span className="font-display text-xl font-bold text-ink clar-num tabular-nums">
                  <Ticker value={Number(guestResult.awareness.amount)} format={formatINR} />
                </span>
              </div>
              <p className="text-sm text-ink leading-relaxed">{guestResult.sentence}</p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-ink-2 clar-num tabular-nums pt-0.5">
                {guestResult.awareness.hours != null && (
                  <span>Work time: {formatHours(guestResult.awareness.hours)}</span>
                )}
                {guestResult.alignment.goal_delay_months != null &&
                  guestResult.alignment.goal_delay_months > 0 && (
                    <span>
                      Goal shift: +{guestResult.alignment.goal_delay_months} months
                    </span>
                  )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--hairline)]">
            <Link
              href={checkHref}
              className="text-xs font-semibold text-[var(--brand-text)] hover:underline"
            >
              Open full AAA breakdown
            </Link>
            <button
              type="button"
              onClick={() => setGuestResult(null)}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-2 hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Clear result
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
