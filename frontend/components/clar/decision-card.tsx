'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { VerdictBadge } from './verdict-badge';
import { TimeRibbon } from './time-ribbon';
import { ProgressBar } from './progress-bar';
import { SourceNote } from './source-note';
import { ReasonList } from './reason-list';
import { OutcomePicker } from './outcome-picker';
import { Skeleton } from './skeleton';
import {
  CATEGORY_META,
  formatINR,
  formatNumberIN,
  formatPercent,
  formatWorkdays,
} from '@/lib/format';
import type { Category, Decision, Persona } from '@/lib/api/client';
import type {
  AlternativesResponse,
  GoalRecord,
  SpendOutcome,
} from '@/contexts/SessionContext';
import { cn } from '@/lib/utils';

interface DecisionCardProps {
  decision: Decision;
  reasons: string[];
  persona: Persona;
  amount: number;
  category: Category;
  monthlyIncome: number;
  hourlyIncome?: number;
  goalActive: boolean;
  isEssential?: boolean;
  goal?: GoalRecord | null;
  timeCost?: { hours: number; label: string } | null;
  timeCostMessage?: string | null;
  alternatives?: AlternativesResponse | null;
  alternativesLoading?: boolean;
  alternativesError?: string | null;
  selectedOutcome?: SpendOutcome | null;
  onSelectOutcome?: (outcome: SpendOutcome) => Promise<void> | void;
  onReset: () => void;
  hideOutcomePicker?: boolean;
}

const HEADER_TINT: Record<Decision, { bg: string; bar: string; border: string }> = {
  ALLOW: {
    bg: 'bg-[var(--verdict-allow-bg)]',
    bar: 'bg-[var(--verdict-allow)]',
    border: 'border-[var(--verdict-allow-border)]',
  },
  WARN: {
    bg: 'bg-[var(--verdict-warn-bg)]',
    bar: 'bg-[var(--verdict-warn)]',
    border: 'border-[var(--verdict-warn-border)]',
  },
  REFLECT: {
    bg: 'bg-[var(--verdict-reflect-bg)]',
    bar: 'bg-[var(--verdict-reflect)]',
    border: 'border-[var(--verdict-reflect-border)]',
  },
};

export function DecisionCard({
  decision,
  reasons,
  amount,
  category,
  monthlyIncome,
  hourlyIncome = 0,
  goalActive,
  isEssential = false,
  goal = null,
  timeCost = null,
  timeCostMessage = null,
  alternatives = null,
  alternativesLoading = false,
  alternativesError = null,
  selectedOutcome = null,
  onSelectOutcome,
  onReset,
  hideOutcomePicker = false,
}: DecisionCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [displayAmount, setDisplayAmount] = useState<number>(prefersReducedMotion ? amount : 0);
  const [outcome, setOutcome] = useState<SpendOutcome | null>(selectedOutcome);
  const [savingOutcome, setSavingOutcome] = useState(false);

  useEffect(() => {
    setOutcome(selectedOutcome);
  }, [selectedOutcome]);

  // Step 1 of ~700ms reveal: amount counts up over ~260ms
  useEffect(() => {
    if (prefersReducedMotion || amount <= 0) {
      setDisplayAmount(amount);
      return;
    }
    let raf = 0;
    const duration = 260;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayAmount(Math.round(amount * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplayAmount(amount);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [amount, prefersReducedMotion]);

  const hours = timeCost?.hours ?? (hourlyIncome > 0 ? Number((amount / hourlyIncome).toFixed(2)) : 0);
  const incomePct = monthlyIncome > 0 && amount > 0 ? (amount / monthlyIncome) * 100 : null;

  const monthlyContribution =
    goal && goal.monthly_contribution > 0
      ? goal.monthly_contribution
      : monthlyIncome > 0
        ? monthlyIncome * 0.2
        : 0;
  const delayMonths =
    goalActive && monthlyContribution > 0 && amount > 0
      ? Number((amount / monthlyContribution).toFixed(1))
      : null;

  const goalName = goal?.title || 'your savings goal';
  const workLabel = hours > 0 ? formatWorkdays(hours) : null;

  const plainSentence = (() => {
    if (isEssential) {
      if (workLabel && delayMonths) {
        return `This essential expense is about ${workLabel} and shifts ${goalName} by ${delayMonths} months. Plan around it calmly.`;
      }
      if (workLabel) {
        return `This essential expense represents about ${workLabel}. Take care of what you need.`;
      }
      return 'Marked as essential. Cover your core needs first and adjust other categories if needed.';
    }

    if (workLabel && delayMonths) {
      return `This is about ${workLabel} and pushes ${goalName} back ${delayMonths} months.`;
    }
    if (workLabel) {
      return `This equals about ${workLabel} at your current hourly rate.`;
    }
    return 'Evaluated deterministically from the numbers you shared.';
  })();

  const tint = HEADER_TINT[decision];
  const categoryLabel = CATEGORY_META[category]?.label ?? category;

  const handleChooseOutcome = async (next: SpendOutcome) => {
    setOutcome(next);
    setSavingOutcome(true);
    try {
      await onSelectOutcome?.(next);
      toast.success('Saved to your history');
    } catch {
      toast.error('Could not save your choice. Try again.');
    } finally {
      setSavingOutcome(false);
    }
  };

  const goldEntry = alternatives?.gold;
  const fdEntry = alternatives?.fd;

  return (
    <article
      aria-label="Spending check result"
      className="space-y-5"
    >
      {/* Result Header with Verdict Wash (420ms wipe-in from left) */}
      <div className={cn('relative overflow-hidden rounded-[16px] border bg-card', tint.border)}>
        <motion.div
          aria-hidden="true"
          initial={prefersReducedMotion ? { opacity: 1 } : { scaleX: 0, opacity: 0.4 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.1 }
              : { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
          }
          className={cn('absolute inset-0 origin-left pointer-events-none', tint.bg)}
        />
        <div
          aria-hidden="true"
          className={cn('absolute left-0 top-0 bottom-0 w-1', tint.bar)}
        />

        <div className="relative p-5 sm:p-6 pl-6 sm:pl-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <VerdictBadge verdict={decision} size="md" />
            <span className="text-sm text-muted-foreground">{categoryLabel}</span>
          </div>

          <div className="space-y-1.5">
            <p className="font-display text-[36px] sm:text-[42px] font-bold leading-tight text-foreground tabular-nums">
              {formatINR(displayAmount)}
            </p>
            <p className="text-base text-foreground leading-relaxed">{plainSentence}</p>
            {isEssential && (
              <p className="text-xs text-muted-foreground">
                Essential expense noted: numbers shown for clarity, never to discourage necessities.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 1. What it costs you */}
      <motion.section
        aria-label="What it costs you"
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.1 : 0.22, delay: prefersReducedMotion ? 0 : 0.12 }}
        className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold font-display text-foreground">
            What it costs you
          </h2>
          {incomePct !== null && (
            <span className="text-sm font-medium text-muted-foreground tabular-nums">
              {formatPercent(incomePct, 1)} of monthly income
            </span>
          )}
        </div>

        {hours > 0 && hourlyIncome > 0 ? (
          <TimeRibbon
            hours={hours}
            hourlyRate={hourlyIncome}
            amount={amount}
            animate={!prefersReducedMotion}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {timeCostMessage || 'Enter an hourly rate above Rs 0 to see the work-day ribbon.'}
          </p>
        )}
      </motion.section>

      {/* 2. What it does to your goal */}
      <motion.section
        aria-label="What it does to your goal"
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.1 : 0.22, delay: prefersReducedMotion ? 0 : 0.32 }}
        className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-3.5"
      >
        <h2 className="text-lg font-semibold font-display text-foreground">
          What it does to your goal
        </h2>

        {goalActive && delayMonths !== null ? (
          <>
            <ProgressBar
              label={goal?.title || 'Monthly savings target'}
              value={goal?.saved_amount ?? 0}
              max={goal?.target_amount ?? Math.max(amount * 4, 60000)}
              ghostValue={amount}
              valueLabel={
                goal?.target_amount
                  ? `${formatINR(goal.saved_amount ?? 0)} of ${formatINR(goal.target_amount)}`
                  : `${formatINR(monthlyContribution)} / month`
              }
              ghostLabel={`This spend equals ${delayMonths} months of saving toward ${goalName}.`}
              tone={decision === 'REFLECT' ? 'reflect' : decision === 'WARN' ? 'warn' : 'clarity'}
            />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Goal tracking is turned off for this check. Turn on an active goal to measure timeline impact.
          </p>
        )}
      </motion.section>

      {/* 3. What else this money could be */}
      <motion.section
        aria-label="What else this money could be"
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.1 : 0.22, delay: prefersReducedMotion ? 0 : 0.42 }}
        className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4"
      >
        <h2 className="text-lg font-semibold font-display text-foreground">
          What else this money could be
        </h2>

        {alternativesLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Skeleton variant="panel" className="h-24" />
            <Skeleton variant="panel" className="h-24" />
          </div>
        ) : alternativesError ? (
          <p className="text-sm text-muted-foreground">
            Reference benchmarks are temporarily offline. Your decision is unaffected.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Gold card */}
            <div className="rounded-[12px] border border-border bg-background/60 p-4 space-y-2">
              <p className="text-sm font-medium text-foreground">24K gold equivalent</p>
              {goldEntry && goldEntry.value !== null ? (
                <p className="text-xl font-semibold font-display text-foreground tabular-nums">
                  {Number(goldEntry.value).toFixed(3)} g
                  {goldEntry.price_per_gram_inr ? (
                    <span className="text-xs font-sans font-normal text-muted-foreground ml-1.5">
                      (at {formatINR(Number(goldEntry.price_per_gram_inr))}/g)
                    </span>
                  ) : null}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Spot gold price unavailable right now.
                </p>
              )}
              <SourceNote
                source={goldEntry?.source || 'gold-api.com'}
                sourceUrl={goldEntry?.source_url}
                fetchedAt={goldEntry?.fetched_at}
                cacheState={goldEntry?.cache_state || 'unavailable'}
                note={goldEntry?.attribution}
              />
            </div>

            {/* FD card */}
            <div className="rounded-[12px] border border-border bg-background/60 p-4 space-y-2">
              <p className="text-sm font-medium text-foreground">1-year fixed deposit</p>
              {fdEntry && fdEntry.value !== null ? (
                <p className="text-xl font-semibold font-display text-foreground tabular-nums">
                  {formatINR(Number(fdEntry.value))}
                  {fdEntry.annual_rate_percent ? (
                    <span className="text-xs font-sans font-normal text-muted-foreground ml-1.5">
                      (at {formatNumberIN(Number(fdEntry.annual_rate_percent), { maximumFractionDigits: 2 })}% p.a.)
                    </span>
                  ) : null}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Indicative bank FD illustration pending verified rate.
                </p>
              )}
              <SourceNote
                source={
                  fdEntry?.source && fdEntry.source !== 'unverified'
                    ? fdEntry.source
                    : 'Indicative reference'
                }
                sourceUrl={fdEntry?.source_url || undefined}
                fetchedAt={fdEntry?.fetched_at}
                cacheState={fdEntry?.cache_state || 'unavailable'}
                note={fdEntry?.note}
              />
            </div>
          </div>
        )}
      </motion.section>

      {/* 4. Why we said this (open by default for WARN & REFLECT, expands last) */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.1 : 0.22, delay: prefersReducedMotion ? 0 : 0.56 }}
      >
        <ReasonList
          reasons={reasons}
          defaultOpen={decision === 'WARN' || decision === 'REFLECT'}
        />
      </motion.div>

      {/* 5. What will you do? */}
      {!hideOutcomePicker && (
        <section
          aria-label="What will you do"
          className="rounded-[16px] border border-border bg-card p-5 sm:p-6"
        >
          <OutcomePicker
            value={outcome}
            onSelect={handleChooseOutcome}
            saving={savingOutcome}
          />
        </section>
      )}

      {/* Footer action & quiet reminder */}
      <div className="space-y-3 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          className="w-full min-h-[44px] rounded-[10px] bg-card"
        >
          <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
          Check another spend
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          This is a suggestion. The decision is yours.
        </p>
      </div>
    </article>
  );
}
