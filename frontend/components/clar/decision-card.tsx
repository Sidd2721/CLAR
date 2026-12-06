'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { LogIn, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { VerdictBadge } from './verdict-badge';
import { TimeRibbon } from './time-ribbon';
import { ProgressBar } from './progress-bar';
import { SourceNote } from './source-note';
import { ReasonList } from './reason-list';
import { OutcomePicker } from './outcome-picker';
import { Banner } from './banner';
import {
  CATEGORY_META,
  formatINR,
  formatNumberIN,
  formatPercent,
} from '@/lib/format';
import type {
  Category,
  Decision,
  GoalResponse,
  SimulateResponse,
} from '@/lib/api/client';
import type { SpendOutcome } from '@/contexts/SessionContext';
import { cn } from '@/lib/utils';

interface DecisionCardProps {
  result: SimulateResponse;
  category: Category;
  hourlyIncome?: number;
  isEssential?: boolean;
  goal?: GoalResponse | null;
  selectedOutcome?: SpendOutcome | null;
  onSelectOutcome?: (
    outcome: SpendOutcome
  ) => Promise<boolean | void> | boolean | void;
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
  result,
  category,
  hourlyIncome = 0,
  isEssential = false,
  goal = null,
  selectedOutcome = null,
  onSelectOutcome,
  onReset,
  hideOutcomePicker = false,
}: DecisionCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const amount = Number(result.awareness?.amount ?? 0);
  const verdict = result.verdict;

  const [displayAmount, setDisplayAmount] = useState<number>(
    prefersReducedMotion ? amount : 0
  );
  const [outcome, setOutcome] = useState<SpendOutcome | null>(selectedOutcome);
  const [savingOutcome, setSavingOutcome] = useState(false);

  useEffect(() => {
    setOutcome(selectedOutcome);
  }, [selectedOutcome]);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [result]);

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

  const hours = Number(result.awareness?.hours ?? 0);
  const incomeSharePct =
    typeof result.awareness?.income_share === 'number'
      ? result.awareness.income_share * 100
      : null;
  const effectiveHourlyRate =
    hourlyIncome > 0 ? hourlyIncome : hours > 0 ? Math.round(amount / hours) : 0;

  const delayMonths = result.alignment?.goal_delay_months ?? null;
  const goalName = result.alignment?.goal_title || goal?.title || 'your savings goal';
  const budgetSharePct =
    typeof result.alignment?.budget_share === 'number'
      ? result.alignment.budget_share * 100
      : null;

  const tint = HEADER_TINT[verdict] ?? HEADER_TINT.WARN;
  const categoryLabel = CATEGORY_META[category]?.label ?? category;

  const OUTCOME_TOAST_LABELS: Record<SpendOutcome, string> = {
    Skip: 'Saved: Skipped it',
    Delayed: 'Saved: Waiting a few days',
    Purchased: 'Saved: Buying it',
    Undecided: 'Saved: Still deciding',
  };

  const handleChooseOutcome = async (next: SpendOutcome) => {
    const previous = outcome;
    setOutcome(next);
    setSavingOutcome(true);
    try {
      const saved = await onSelectOutcome?.(next);
      if (saved === false) {
        setOutcome(previous);
        toast.error('Could not save your choice. Try again.');
        return;
      }
      toast.success(OUTCOME_TOAST_LABELS[next] ?? 'Saved to your history');
    } catch {
      setOutcome(previous);
      toast.error('Could not save your choice. Try again.');
    } finally {
      setSavingOutcome(false);
    }
  };

  const gold = result.alternatives?.gold;
  const fd = result.alternatives?.fd;
  const fdOneYear = fd?.['1y'];
  const fdThreeYear = fd?.['3y'];

  return (
    <article
      aria-label="Spending check result"
      className="space-y-5"
      data-pause-zone
    >
      {/* Result Header with Verdict Wash */}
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
            <VerdictBadge verdict={verdict} size="md" />
            <span className="text-sm text-muted-foreground">{categoryLabel}</span>
          </div>

          <div className="space-y-1.5">
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-[36px] sm:text-[42px] font-bold leading-tight text-foreground tabular-nums focus:outline-none"
            >
              {formatINR(displayAmount)}
            </h2>
            <p className="text-base text-foreground leading-relaxed">{result.sentence}</p>
            {isEssential && (
              <p className="text-xs text-muted-foreground">
                Essential expense noted: shown for clarity, never to discourage necessities.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 1. Time cost */}
      <motion.section
        aria-label="What it costs in your time"
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: prefersReducedMotion ? 0.1 : 0.22,
          delay: prefersReducedMotion ? 0 : 0.12,
        }}
        className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold font-display text-foreground">
            What it costs in your time
          </h3>
          {incomeSharePct !== null && (
            <span className="text-sm font-medium text-muted-foreground tabular-nums">
              {formatPercent(incomeSharePct, 1)} of monthly income
            </span>
          )}
        </div>

        {hours > 0 && effectiveHourlyRate > 0 ? (
          <TimeRibbon
            hours={hours}
            hourlyRate={effectiveHourlyRate}
            amount={amount}
            animate={!prefersReducedMotion}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Add your hourly earnings above ₹0 to inspect working blocks.
          </p>
        )}
      </motion.section>

      {/* 2. Goal & budget alignment */}
      <motion.section
        aria-label="What it does to your goal"
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: prefersReducedMotion ? 0.1 : 0.22,
          delay: prefersReducedMotion ? 0 : 0.32,
        }}
        className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-3.5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold font-display text-foreground">
            What it does to your goal
          </h3>
          {budgetSharePct !== null && (
            <span className="text-sm text-muted-foreground tabular-nums">
              {formatPercent(budgetSharePct, 0)} of flexible budget
            </span>
          )}
        </div>

        {delayMonths !== null && delayMonths > 0 ? (
          <ProgressBar
            label={goalName}
            value={goal?.saved_amount ?? 0}
            max={goal?.target_amount ?? Math.max(amount * 4, 60000)}
            ghostValue={amount}
            valueLabel={
              goal?.target_amount
                ? `${formatINR(goal.saved_amount ?? 0)} of ${formatINR(goal.target_amount)}`
                : `${formatINR(amount)} checked`
            }
            ghostLabel={
              result.alignment.goal_months_now != null &&
              result.alignment.goal_months_with_purchase != null
                ? `Goal timeline moves from ${result.alignment.goal_months_now} to ${result.alignment.goal_months_with_purchase} months (+${delayMonths} months).`
                : `Adds about ${delayMonths} months to ${goalName}.`
            }
            tone={
              verdict === 'REFLECT'
                ? 'reflect'
                : verdict === 'WARN'
                  ? 'warn'
                  : 'clarity'
            }
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Add an active savings goal in Goals to see exactly how each spend shifts your finish line.
          </p>
        )}
      </motion.section>

      {/* 3. What else this money could be */}
      <motion.section
        aria-label="What else this money could be"
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: prefersReducedMotion ? 0.1 : 0.22,
          delay: prefersReducedMotion ? 0 : 0.42,
        }}
        className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4"
      >
        <h3 className="text-lg font-semibold font-display text-foreground">
          What else this money could be
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-[12px] border border-border bg-background/60 p-4 space-y-2">
            <p className="text-sm font-medium text-foreground">24K gold equivalent</p>
            <p className="text-xl font-semibold font-display text-foreground tabular-nums">
              {gold ? `${Number(gold.grams).toFixed(3)} g` : '—'}
              {gold?.inr_per_gram ? (
                <span className="text-xs font-sans font-normal text-muted-foreground ml-1.5">
                  (at {formatINR(Number(gold.inr_per_gram))}/g)
                </span>
              ) : null}
            </p>
            <SourceNote
              source={gold?.source || 'Illustrative benchmark'}
              freshness={gold?.freshness || 'illustrative'}
            />
          </div>

          <div className="rounded-[12px] border border-border bg-background/60 p-4 space-y-2">
            <p className="text-sm font-medium text-foreground">Fixed deposit growth</p>
            <p className="text-xl font-semibold font-display text-foreground tabular-nums">
              {fdOneYear ? formatINR(Number(fdOneYear.maturity)) : '—'}
              {fdOneYear ? (
                <span className="text-xs font-sans font-normal text-muted-foreground ml-1.5">
                  in 1y ({formatNumberIN(fdOneYear.rate * 100, { maximumFractionDigits: 2 })}%)
                </span>
              ) : null}
            </p>
            {fdThreeYear && (
              <p className="text-xs text-muted-foreground tabular-nums">
                In 3 years: {formatINR(Number(fdThreeYear.maturity))}
              </p>
            )}
            <SourceNote
              source={fd?.source || 'Illustrative benchmark'}
              freshness={fd?.freshness || 'illustrative'}
            />
          </div>
        </div>
      </motion.section>

      {/* 4. Why we said this */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: prefersReducedMotion ? 0.1 : 0.22,
          delay: prefersReducedMotion ? 0 : 0.56,
        }}
      >
        <ReasonList
          reasons={result.reasons}
          defaultOpen={verdict === 'WARN' || verdict === 'REFLECT'}
        />
      </motion.div>

      {/* 5. Outcome recording (signed-in saved check vs guest) */}
      {!hideOutcomePicker && (
        <section
          aria-label="Record what you decided"
          className="rounded-[16px] border border-border bg-card p-5 sm:p-6"
        >
          {result.decision_id ? (
            <OutcomePicker
              value={outcome}
              onSelect={handleChooseOutcome}
              saving={savingOutcome}
            />
          ) : (
            <Banner
              variant="info"
              title="Guest check — not saved to history"
              action={
                <Button asChild size="sm" variant="outline" className="min-h-[36px] rounded-[10px] bg-card">
                  <Link href="/login?next=/check">
                    <LogIn className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                    Sign in
                  </Link>
                </Button>
              }
            >
              Sign in to save checks, record your choice, and track your pause rate over time.
            </Banner>
          )}
        </section>
      )}

      {/* Footer reset & quiet disclaimer */}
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
          This is a calm suggestion based on your stated numbers. The decision is always yours.
        </p>
      </div>
    </article>
  );
}
