'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { HelpCircle, LogIn, RotateCcw, Scale } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { VerdictBadge } from './verdict-badge';
import { VerdictOrb, IsometricSlabs } from './verdict-orb';
import { TimeRibbon } from './time-ribbon';
import { ProgressBar } from './progress-bar';
import { SourceNote } from './source-note';
import { ReasonList } from './reason-list';
import { OutcomePicker } from './outcome-picker';
import { Banner } from './banner';
import { Ticker } from './ticker';
import { useTilt } from '@/hooks/use-tilt';
import { rise, stagger } from '@/lib/motion';
import { COPY, VERDICT_EXPLAINERS } from '@/lib/copy';
import {
  CATEGORY_META,
  formatINR,
  formatNumberIN,
  formatPct,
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
  monthlyIncome?: number;
  discretionaryBudget?: number;
  isEssential?: boolean;
  goal?: GoalResponse | null;
  selectedOutcome?: SpendOutcome | null;
  onSelectOutcome?: (
    outcome: SpendOutcome
  ) => Promise<boolean | void> | boolean | void;
  onReset: () => void;
  hideOutcomePicker?: boolean;
  interactiveTilt?: boolean;
  syncAtmosphere?: boolean;
}

const OUTCOME_TOAST_LABELS: Record<SpendOutcome, string> = {
  Skip: 'Saved: Skipped it',
  Delayed: 'Saved: Waiting a few days',
  Purchased: 'Saved: Buying it',
  Undecided: 'Saved: Still deciding',
};

export function DecisionCard({
  result,
  category,
  hourlyIncome = 0,
  monthlyIncome = 0,
  discretionaryBudget = 0,
  isEssential = false,
  goal = null,
  selectedOutcome = null,
  onSelectOutcome,
  onReset,
  hideOutcomePicker = false,
  interactiveTilt = true,
  syncAtmosphere = true,
}: DecisionCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const headerTiltRef = useTilt<HTMLDivElement>(5);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const amount = Number(result.awareness?.amount ?? 0);
  const verdict = result.verdict;

  const [outcome, setOutcome] = useState<SpendOutcome | null>(selectedOutcome);
  const [savingOutcome, setSavingOutcome] = useState(false);
  const [showFormula, setShowFormula] = useState(false);
  const [showHowDecides, setShowHowDecides] = useState(false);

  useEffect(() => {
    setOutcome(selectedOutcome);
  }, [selectedOutcome]);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [result]);

  useEffect(() => {
    if (!syncAtmosphere) return;
    document.documentElement.dataset.verdict = verdict.toLowerCase();
    return () => {
      delete document.documentElement.dataset.verdict;
    };
  }, [verdict, syncAtmosphere]);

  const hours = Number(result.awareness?.hours ?? 0);
  const rawIncomeShare = result.awareness?.income_share;
  const incomeSharePct =
    typeof rawIncomeShare === 'number'
      ? rawIncomeShare === 0 && amount > 0 && monthlyIncome > 0
        ? (amount / monthlyIncome) * 100
        : rawIncomeShare * 100
      : monthlyIncome > 0 && amount > 0
        ? (amount / monthlyIncome) * 100
        : null;
  const effectiveHourlyRate =
    hourlyIncome > 0 ? hourlyIncome : hours > 0 ? Math.round(amount / hours) : 0;

  const delayMonths = result.alignment?.goal_delay_months ?? null;
  const goalName = result.alignment?.goal_title || goal?.title || 'your savings goal';
  const rawBudgetShare = result.alignment?.budget_share;
  // Derive high-precision share when local budget is known so engine 1-decimal rounding never hides small fractions (e.g. 500/15000 = 3.3%)
  const budgetSharePct =
    discretionaryBudget > 0 && amount > 0
      ? (amount / discretionaryBudget) * 100
      : typeof rawBudgetShare === 'number'
        ? rawBudgetShare * 100
        : null;

  const categoryLabel = CATEGORY_META[category]?.label ?? category;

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
      toast.success(OUTCOME_TOAST_LABELS[next] ?? 'Saved your choice', {
        duration: 6000,
        action:
          previous && previous !== next
            ? {
                label: 'Undo',
                onClick: async () => {
                  setOutcome(previous);
                  await onSelectOutcome?.(previous);
                },
              }
            : undefined,
      });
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
  const fdFiveYear = fd?.['5y'];

  const verdictColorVar =
    verdict === 'ALLOW'
      ? 'var(--allow)'
      : verdict === 'WARN'
        ? 'var(--warn)'
        : 'var(--reflect)';

  return (
    <motion.article
      aria-label="Spending check result"
      variants={stagger(0.05)}
      initial={prefersReducedMotion ? false : 'hidden'}
      animate="show"
      className="space-y-5"
      data-pause-zone
    >
      {/* Result Header with VerdictOrb + Isometric Slabs + Verdict Wipe */}
      <motion.div
        ref={interactiveTilt ? headerTiltRef : undefined}
        variants={rise}
        data-verdict={verdict.toLowerCase()}
        className={cn(
          'raised gborder rounded-[28px] overflow-hidden',
          interactiveTilt && 'tilt'
        )}
      >
        <div className="result-head relative p-5 sm:p-7">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5">
            <VerdictOrb verdict={verdict} />

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <VerdictBadge verdict={verdict} size="md" />
                <span className="rounded-full border border-line bg-surface/80 px-2.5 py-0.5 text-xs font-medium text-ink-2">
                  {categoryLabel}
                </span>
              </div>

              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-[36px] sm:text-[42px] font-bold leading-none text-ink tabular-nums focus:outline-none"
              >
                <Ticker value={amount} format={formatINR} />
              </h2>

              <p className="text-base font-medium text-ink leading-relaxed">
                {result.sentence}
              </p>

              <p className="text-xs leading-relaxed" style={{ color: verdictColorVar }}>
                {VERDICT_EXPLAINERS[verdict]}
              </p>

              {isEssential && (
                <p className="text-xs text-ink-2">
                  Essential expense noted: shown for clarity, never to discourage necessities.
                </p>
              )}
            </div>

            {hours > 0 && <IsometricSlabs hours={hours} />}
          </div>
        </div>
      </motion.div>

      {/* 1. Time cost */}
      <motion.section
        aria-label="What it costs in your time"
        variants={rise}
        className="raised rounded-[20px] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold font-display text-ink">
            What it costs in your time
          </h3>
          <div className="flex items-center gap-3">
            {incomeSharePct !== null && (
              <span className="text-sm font-medium text-ink-2 tabular-nums">
                {formatPct(incomeSharePct)} of monthly income
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowFormula((p) => !p)}
              aria-expanded={showFormula}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-text hover:underline min-h-[28px]"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Formula
            </button>
          </div>
        </div>

        {showFormula && (
          <p className="rounded-xl bg-canvas-2 px-3 py-2 text-xs text-ink-2 leading-relaxed">
            Work hours = purchase amount divided by your hourly earnings (1 workday = 8 hours).
            Income share = purchase amount divided by monthly take-home income.
          </p>
        )}

        {hours > 0 && effectiveHourlyRate > 0 ? (
          <TimeRibbon
            hours={hours}
            hourlyRate={effectiveHourlyRate}
            amount={amount}
            animate={!prefersReducedMotion}
            interactive={syncAtmosphere}
          />
        ) : (
          <p className="text-sm text-ink-2">
            Add your hourly earnings above ₹0 to inspect working blocks.
          </p>
        )}
      </motion.section>

      {/* 2. Goal & budget alignment */}
      <motion.section
        aria-label="What it does to your goal"
        variants={rise}
        className="raised rounded-[20px] p-5 sm:p-6 space-y-3.5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold font-display text-ink">
            What it does to your goal
          </h3>
          {budgetSharePct !== null && (
            <span className="text-sm font-medium text-ink-2 tabular-nums">
              {formatPct(budgetSharePct)} of flexible budget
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-2">
              Add an active savings goal in Goals to see how each spend shifts your timeline.
            </p>
            <Button asChild size="sm" variant="outline" className="rounded-xl">
              <Link href="/goals">Set a goal</Link>
            </Button>
          </div>
        )}
      </motion.section>

      {/* 3. What else this money could be */}
      <motion.section
        aria-label="What else this money could be"
        variants={rise}
        className="raised rounded-[20px] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <h3 className="text-lg font-semibold font-display text-ink">
            What else this money could be
          </h3>
          <Link href="/data-sources" className="text-xs font-medium text-brand-text hover:underline">
            Data sources
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-line bg-canvas-2/60 p-4 space-y-2">
            <p className="text-sm font-medium text-ink">24K gold equivalent</p>
            <p className="text-xl font-semibold font-display text-ink tabular-nums">
              {gold ? `${Number(gold.grams).toFixed(3)} g` : COPY.errors.benchmarkUnavailable}
              {gold?.inr_per_gram ? (
                <span className="text-xs font-sans font-normal text-ink-2 ml-1.5">
                  (at {formatINR(Number(gold.inr_per_gram))}/g)
                </span>
              ) : null}
            </p>
            <SourceNote
              source={gold?.source || 'Illustrative benchmark'}
              freshness={gold?.freshness || 'illustrative'}
            />
          </div>

          <div className="rounded-2xl border border-line bg-canvas-2/60 p-4 space-y-2">
            <p className="text-sm font-medium text-ink">Fixed deposit growth</p>
            <p className="text-xl font-semibold font-display text-ink tabular-nums">
              {fdOneYear ? formatINR(Number(fdOneYear.maturity)) : COPY.errors.benchmarkUnavailable}
              {fdOneYear ? (
                <span className="text-xs font-sans font-normal text-ink-2 ml-1.5">
                  in 1y ({formatNumberIN(fdOneYear.rate * 100, { maximumFractionDigits: 2 })}%)
                </span>
              ) : null}
            </p>
            {(fdThreeYear || fdFiveYear) && (
              <p className="text-xs text-ink-2 tabular-nums">
                {fdThreeYear ? `3y: ${formatINR(Number(fdThreeYear.maturity))}` : ''}
                {fdThreeYear && fdFiveYear ? ' | ' : ''}
                {fdFiveYear ? `5y: ${formatINR(Number(fdFiveYear.maturity))}` : ''}
              </p>
            )}
            <p className="text-[11px] text-ink-3">
              Quarterly compounding illustration; no tax or charges deducted.
            </p>
            <SourceNote
              source={fd?.source || 'Illustrative benchmark'}
              freshness={fd?.freshness || 'illustrative'}
            />
          </div>
        </div>
      </motion.section>

      {/* 4. Why we said this */}
      <motion.div variants={rise}>
        <ReasonList
          reasons={result.reasons}
          defaultOpen={verdict === 'WARN' || verdict === 'REFLECT'}
        />
      </motion.div>

      {/* 5. Outcome recording (signed-in saved check vs guest) */}
      {!hideOutcomePicker && (
        <motion.section
          aria-label="Record what you decided"
          variants={rise}
          className="raised rounded-[20px] p-5 sm:p-6"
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
                <Button asChild size="sm" variant="outline" className="min-h-[36px] rounded-xl bg-surface">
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
        </motion.section>
      )}

      {/* Footer reset, How CLAR decides, & quiet disclaimer */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            className="flex-1 min-h-[44px] rounded-xl bg-surface border-line-strong text-ink"
          >
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
            Check another spend
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setShowHowDecides((p) => !p)}
            aria-expanded={showHowDecides}
            className="min-h-[44px] rounded-xl text-ink-2 hover:text-ink"
          >
            <Scale className="mr-2 h-4 w-4" aria-hidden="true" />
            {COPY.howClarDecides.title}
          </Button>
        </div>

        {showHowDecides && (
          <div className="rounded-2xl border border-line bg-surface p-4 space-y-2 text-xs text-ink-2">
            <p className="font-semibold text-ink">{COPY.howClarDecides.title}</p>
            <ul className="list-disc pl-4 space-y-1">
              {COPY.howClarDecides.points.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-center text-xs text-ink-3">
          {COPY.suggestionReminder}
        </p>
      </div>
    </motion.article>
  );
}
