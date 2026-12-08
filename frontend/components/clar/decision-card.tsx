'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import { HelpCircle, LogIn, Plus, RotateCcw, Scale, Target } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VerdictBadge } from './verdict-badge';
import { VerdictOrb, IsometricSlabs } from './verdict-orb';
import { Vessel } from './vessel';
import { TimeRibbon } from './time-ribbon';
import { GoldCoin, useLiquidTilt } from './gold-coin';
import { FdCurve } from './fd-curve';
import { ProgressBar } from './progress-bar';
import { SourceNote } from './source-note';
import { ReasonList } from './reason-list';
import { OutcomePicker } from './outcome-picker';
import { Banner } from './banner';
import { Ticker } from './ticker';
import { LiquidButton } from './liquid-button';
import { rise, stagger, useFxConfig } from '@/lib/motion';
import { COPY, VERDICT_EXPLAINERS } from '@/lib/copy';
import { formatDateShortIN, isValidISODate, todayIST } from '@/lib/dates';
import {
  CATEGORY_META,
  formatHours,
  formatINR,
  formatNumberIN,
  formatPct,
  VERDICT_META,
} from '@/lib/format';
import {
  getToken,
  type Category,
  type GoalResponse,
  type SimulateResponse,
} from '@/lib/api/client';
import {
  saveGoalToApi,
  type SpendOutcome,
} from '@/contexts/SessionContext';
import { cn } from '@/lib/utils';

export const GUEST_GOAL_DRAFT_KEY = 'clar_guest_goal_draft';

export interface GuestGoalDraft {
  title: string;
  target_amount: number;
  saved_amount: number;
  monthly_contribution: number;
}

export function loadGuestGoalDraft(): GuestGoalDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GUEST_GOAL_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestGoalDraft>;
    if (parsed.title && typeof parsed.target_amount === 'number' && parsed.target_amount > 0) {
      return {
        title: parsed.title,
        target_amount: parsed.target_amount,
        saved_amount: Math.max(0, Number(parsed.saved_amount ?? 0)),
        monthly_contribution: Math.max(0, Number(parsed.monthly_contribution ?? 0)),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function pickStrongestReason(
  result: SimulateResponse,
  goalName: string,
  budgetSharePct: number | null
): string {
  const substantive = result.reasons.filter(
    (r) => !r.toLowerCase().startsWith('reference only')
  );
  if (substantive.length === 0) {
    return VERDICT_META[result.verdict].shortSummary;
  }
  const lowerAll = substantive.map((s) => s.toLowerCase());
  const delayMonths = result.alignment?.goal_delay_months;
  if (
    lowerAll.some((s) => s.includes('delays ')) &&
    typeof delayMonths === 'number' &&
    delayMonths > 0
  ) {
    return `Main factor: delays ${goalName} by ${delayMonths} ${delayMonths === 1 ? 'month' : 'months'}.`;
  }
  if (lowerAll.some((s) => s.includes('discretionary budget')) && budgetSharePct !== null) {
    return `Main factor: uses ${formatPct(budgetSharePct)} of your monthly flexible budget.`;
  }
  const hours = Number(result.awareness?.hours ?? 0);
  if (lowerAll.some((s) => s.includes('hours of your work')) && hours > 0) {
    return `Main factor: equals ${formatHours(hours)} of your work.`;
  }
  if (lowerAll.some((s) => s.includes('similar spends') || s.includes('similar purchases'))) {
    return 'Main factor: recent spending pace in this category is elevated.';
  }
  if (lowerAll.some((s) => s.includes('small recurring spends'))) {
    return 'Main factor: small recurring spends add up over a year.';
  }
  return VERDICT_META[result.verdict].shortSummary;
}

export interface DecisionCardProps {
  result: SimulateResponse;
  category: Category;
  hourlyIncome?: number;
  monthlyIncome?: number;
  discretionaryBudget?: number;
  isEssential?: boolean;
  plannedDate?: string | null;
  goal?: GoalResponse | null;
  selectedOutcome?: SpendOutcome | null;
  onSelectOutcome?: (
    outcome: SpendOutcome
  ) => Promise<boolean | void> | boolean | void;
  onReset: () => void;
  onGoalCreated?: (goal: GoalResponse | GuestGoalDraft, isGuest: boolean) => void;
  hideOutcomePicker?: boolean;
  interactiveTilt?: boolean;
  syncAtmosphere?: boolean;
  autoFocusHeading?: boolean;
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
  plannedDate = null,
  goal = null,
  selectedOutcome = null,
  onSelectOutcome,
  onReset,
  onGoalCreated,
  hideOutcomePicker = false,
  interactiveTilt = true,
  syncAtmosphere = true,
  autoFocusHeading = true,
}: DecisionCardProps) {
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const { isOff } = useFxConfig();
  const disableEntrance = Boolean(prefersReducedMotion || isOff);

  // Tilt (<= 6deg + gloss follow) ONLY on the verdict card and GoldCoin (Spec 7.3)
  const headerTiltRef = useLiquidTilt<HTMLDivElement>(interactiveTilt, 5);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const outcomeSectionRef = useRef<HTMLElement | null>(null);
  const amount = Number(result.awareness?.amount ?? 0);
  const verdict = result.verdict;

  const [outcome, setOutcome] = useState<SpendOutcome | null>(selectedOutcome);
  const [savingOutcome, setSavingOutcome] = useState(false);
  const [showFormula, setShowFormula] = useState(false);
  const [showHowDecides, setShowHowDecides] = useState(false);

  const [inlineGoalOpen, setInlineGoalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('Emergency fund');
  const [goalTarget, setGoalTarget] = useState('100000');
  const [goalMonthly, setGoalMonthly] = useState('5000');
  const [savingGoal, setSavingGoal] = useState(false);
  const [localGoal, setLocalGoal] = useState<GoalResponse | null>(goal);
  const [guestGoalDraft, setGuestGoalDraft] = useState<GuestGoalDraft | null>(null);

  useEffect(() => {
    setLocalGoal(goal);
  }, [goal]);

  useEffect(() => {
    if (!goal && typeof window !== 'undefined' && !getToken()) {
      setGuestGoalDraft(loadGuestGoalDraft());
    }
  }, [goal]);

  useEffect(() => {
    setOutcome(selectedOutcome);
  }, [selectedOutcome]);

  useEffect(() => {
    if (!autoFocusHeading) return;
    headingRef.current?.focus({ preventScroll: true });
  }, [result, autoFocusHeading]);

  useEffect(() => {
    if (!syncAtmosphere) return;
    document.documentElement.dataset.verdict = verdict.toLowerCase();
    return () => {
      delete document.documentElement.dataset.verdict;
    };
  }, [verdict, syncAtmosphere]);

  // Handle null awareness fields safely per API_CONTRACTS.md
  const rawHours = result.awareness?.hours as number | null | undefined;
  const hours: number | null =
    typeof rawHours === 'number' && Number.isFinite(rawHours) ? rawHours : null;
  const numericHours = hours ?? 0;

  const rawIncomeShare = result.awareness?.income_share as number | null | undefined;
  const incomeSharePct =
    typeof rawIncomeShare === 'number' && Number.isFinite(rawIncomeShare)
      ? rawIncomeShare === 0 && amount > 0 && monthlyIncome > 0
        ? (amount / monthlyIncome) * 100
        : rawIncomeShare * 100
      : monthlyIncome > 0 && amount > 0
        ? (amount / monthlyIncome) * 100
        : null;

  const effectiveHourlyRate =
    hourlyIncome > 0 ? hourlyIncome : numericHours > 0 ? Math.round(amount / numericHours) : 0;

  const activeGoal = localGoal ?? goal;
  const delayMonths = result.alignment?.goal_delay_months ?? null;
  const goalName =
    result.alignment?.goal_title ||
    activeGoal?.title ||
    guestGoalDraft?.title ||
    'your savings goal';
  const rawBudgetShare = result.alignment?.budget_share;
  const budgetSharePct =
    discretionaryBudget > 0 && amount > 0
      ? (amount / discretionaryBudget) * 100
      : typeof rawBudgetShare === 'number' && Number.isFinite(rawBudgetShare)
        ? rawBudgetShare * 100
        : null;

  const categoryLabel = CATEGORY_META[category]?.label ?? category;
  const strongestReason = pickStrongestReason(result, goalName, budgetSharePct);

  const goalTargetVal =
    activeGoal?.target_amount ?? guestGoalDraft?.target_amount ?? Math.max(amount * 4, 60000);
  const goalSavedVal = activeGoal?.saved_amount ?? guestGoalDraft?.saved_amount ?? 0;
  const goalMonthlyVal =
    activeGoal?.monthly_contribution ?? guestGoalDraft?.monthly_contribution ?? 0;
  const goalProgressPct = Math.min(
    100,
    Math.max(0, Math.round((goalSavedVal / Math.max(goalTargetVal, 1)) * 100))
  );
  const goalAfterSpendPct = Math.max(
    0,
    Math.min(
      100,
      Math.round((Math.max(0, goalSavedVal - amount) / Math.max(goalTargetVal, 1)) * 100)
    )
  );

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

  const handleInlineGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    const monthly = Number(goalMonthly || '0');
    const cleanTitle = goalTitle.trim();
    if (!cleanTitle || !Number.isFinite(target) || target <= 0) {
      toast.error('Enter a goal name and a target amount above ₹0.');
      return;
    }

    const token = getToken();
    if (!token) {
      const draft: GuestGoalDraft = {
        title: cleanTitle,
        target_amount: target,
        saved_amount: 0,
        monthly_contribution: Number.isFinite(monthly) && monthly >= 0 ? monthly : 0,
      };
      try {
        localStorage.setItem(GUEST_GOAL_DRAFT_KEY, JSON.stringify(draft));
      } catch {
        // ignore storage quota errors
      }
      setGuestGoalDraft(draft);
      setInlineGoalOpen(false);
      onGoalCreated?.(draft, true);
      toast.success('Goal saved in this browser for your checks.');
      return;
    }

    setSavingGoal(true);
    try {
      const res = await saveGoalToApi({
        title: cleanTitle,
        target_amount: target,
        saved_amount: 0,
        monthly_contribution: Number.isFinite(monthly) && monthly >= 0 ? monthly : 0,
        is_active: true,
      });
      setLocalGoal(res.goal);
      queryClient.setQueryData(['active-goal'], res.goal);
      await queryClient.invalidateQueries({ queryKey: ['goals'] });
      setInlineGoalOpen(false);
      onGoalCreated?.(res.goal, false);
      toast.success('Goal saved and active.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save goal.');
    } finally {
      setSavingGoal(false);
    }
  };

  const gold = result.alternatives?.gold;
  const fd = result.alternatives?.fd;
  const fdOneYear = fd?.['1y'];
  const fdThreeYear = fd?.['3y'];
  const fdFiveYear = fd?.['5y'];

  const hasPersonalInputs =
    effectiveHourlyRate > 0 ||
    budgetSharePct !== null ||
    goalMonthlyVal > 0 ||
    incomeSharePct !== null;

  const goalEquivalentMonths =
    goalMonthlyVal > 0 && amount > 0
      ? Number((amount / goalMonthlyVal).toFixed(1))
      : null;

  const verdictColorVar =
    verdict === 'ALLOW'
      ? 'var(--verdict-allow)'
      : verdict === 'WARN'
        ? 'var(--verdict-warn)'
        : 'var(--verdict-reflect)';

  return (
    <motion.article
      aria-label="Spending check result"
      variants={stagger(0.04)}
      initial={disableEntrance ? false : 'hidden'}
      animate="show"
      className="space-y-5"
      data-pause-zone
    >
      {/* Dedicated polite aria-live summary */}
      <div role="status" aria-live="polite" className="sr-only">
        {`Result ready: ${VERDICT_META[verdict].label} for ${formatINR(amount)}. ${strongestReason}`}
      </div>

      {/* Result Header with VerdictOrb + Strongest Reason + Primary Action */}
      <motion.div
        ref={interactiveTilt ? headerTiltRef : undefined}
        variants={rise}
        data-verdict={verdict.toLowerCase()}
        className={cn(
          'raised gborder rounded-[28px] overflow-hidden',
          interactiveTilt && 'tilt'
        )}
      >
        <div className="result-head relative p-6 sm:p-7">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
            <div className="flex items-center shrink-0">
              <VerdictOrb verdict={verdict} showLabel={false} />
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <VerdictBadge verdict={verdict} size="md" />
                <div className="flex flex-wrap items-center gap-2">
                  {plannedDate && isValidISODate(plannedDate) && plannedDate !== todayIST() && (
                    <span className="rounded-full border border-[var(--hairline)] bg-[var(--panel)]/85 px-2.5 py-0.5 text-xs font-medium text-ink-2">
                      Planned for {formatDateShortIN(plannedDate)}
                    </span>
                  )}
                  <span className="rounded-full border border-[var(--hairline)] bg-[var(--panel)]/85 px-2.5 py-0.5 text-xs font-medium text-ink-2">
                    {categoryLabel}
                  </span>
                </div>
              </div>

              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-[36px] sm:text-[40px] font-bold leading-none text-ink clar-num tabular-nums pt-0.5 focus:outline-none"
              >
                <Ticker value={amount} format={formatINR} />
              </h2>

              <p className="text-base font-semibold text-ink leading-snug">
                {strongestReason}
              </p>

              <p className="text-sm text-ink-2 leading-relaxed">{result.sentence}</p>

              <p className="text-xs leading-relaxed pt-0.5" style={{ color: verdictColorVar }}>
                {VERDICT_EXPLAINERS[verdict]}
              </p>

              {isEssential && (
                <p className="text-xs text-ink-2">
                  Essential expense noted: shown for clarity, never to discourage necessities.
                </p>
              )}

              {!hideOutcomePicker && (
                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  {result.decision_id ? (
                    <LiquidButton
                      type="button"
                      size="sm"
                      onClick={() =>
                        outcomeSectionRef.current?.scrollIntoView({
                          behavior: isOff ? 'auto' : 'smooth',
                          block: 'center',
                        })
                      }
                      className="min-h-[38px] rounded-[12px] px-4 text-xs"
                    >
                      Record your decision
                    </LiquidButton>
                  ) : (
                    <LiquidButton
                      type="button"
                      size="sm"
                      liquidTone="surface"
                      onClick={onReset}
                      className="min-h-[38px] rounded-[12px] px-4 text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Check another spend
                    </LiquidButton>
                  )}
                </div>
              )}
            </div>

            {numericHours > 0 && <IsometricSlabs hours={numericHours} />}
          </div>
        </div>
      </motion.div>

      {/* 1. Awareness: Time cost */}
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
              <span className="text-sm font-medium text-ink-2 clar-num tabular-nums">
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
          <p className="rounded-xl bg-[var(--sunken)] px-3 py-2 text-xs text-ink-2 leading-relaxed">
            Work hours = purchase amount divided by your hourly earnings (1 workday = 8 hours).
            Income share = purchase amount divided by monthly take-home income.
          </p>
        )}

        {numericHours > 0 && effectiveHourlyRate > 0 ? (
          <TimeRibbon
            hours={hours}
            hourlyRate={effectiveHourlyRate}
            amount={amount}
            animate={!disableEntrance}
            interactive={syncAtmosphere}
          />
        ) : (
          <p className="text-sm text-ink-2">
            Add your hourly earnings above ₹0 to inspect working blocks.
          </p>
        )}
      </motion.section>

      {/* 2. Alignment: Goal effect vessel (brand gradient ONLY, never verdict hues) */}
      <motion.section
        aria-label="What it does to your goal"
        variants={rise}
        className="raised rounded-[20px] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold font-display text-ink">
            What it does to your goal
          </h3>
          {budgetSharePct !== null && (
            <span className="text-sm font-medium text-ink-2 clar-num tabular-nums">
              {formatPct(budgetSharePct)} of flexible budget
            </span>
          )}
        </div>

        {(delayMonths !== null && delayMonths > 0) || activeGoal || guestGoalDraft ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <Vessel
              level={goalProgressPct}
              ghostLevel={goalAfterSpendPct}
              hue="brand"
              label={goalName}
              savedAmount={goalSavedVal}
              targetAmount={goalTargetVal}
              valueText={`${goalProgressPct}%`}
              size="sm"
            />
            <div className="flex-1 min-w-0 space-y-2">
              <ProgressBar
                label={goalName}
                value={goalSavedVal}
                max={goalTargetVal}
                ghostValue={amount}
                valueLabel={
                  goalTargetVal
                    ? `${formatINR(goalSavedVal)} of ${formatINR(goalTargetVal)}`
                    : `${formatINR(amount)} checked`
                }
                ghostLabel={
                  delayMonths !== null &&
                  delayMonths > 0 &&
                  result.alignment.goal_months_now != null &&
                  result.alignment.goal_months_with_purchase != null
                    ? `Goal timeline moves from ${result.alignment.goal_months_now} to ${result.alignment.goal_months_with_purchase} months (+${delayMonths} months).`
                    : goalEquivalentMonths !== null
                      ? `Spending ${formatINR(amount)} equals ${goalEquivalentMonths} months of saving toward ${goalName}.`
                      : delayMonths
                        ? `Adds about ${delayMonths} months to ${goalName}.`
                        : undefined
                }
                tone="clarity"
              />
              {guestGoalDraft && !activeGoal && (
                <p className="text-xs text-ink-2">
                  Saved in this browser.{' '}
                  <Link href="/login?next=/check" className="text-brand-text font-medium hover:underline">
                    Sign in
                  </Link>{' '}
                  to sync this goal across checks.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-2">
                Add a savings goal to see how each spend shifts your finish line.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setInlineGoalOpen((prev) => !prev)}
                aria-expanded={inlineGoalOpen}
                className="rounded-xl min-h-[38px]"
              >
                <Target className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                {inlineGoalOpen ? 'Close' : 'Set a goal'}
              </Button>
            </div>

            {inlineGoalOpen && (
              <form
                onSubmit={handleInlineGoalSubmit}
                className="rounded-2xl border border-[var(--hairline)] bg-[var(--sunken)]/60 p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="inline-goal-title" className="text-xs">
                      Goal name
                    </Label>
                    <Input
                      id="inline-goal-title"
                      required
                      value={goalTitle}
                      onChange={(e) => setGoalTitle(e.target.value)}
                      placeholder="Emergency fund"
                      className="h-10 rounded-xl bg-[var(--panel)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="inline-goal-target" className="text-xs">
                      Target (₹)
                    </Label>
                    <Input
                      id="inline-goal-target"
                      type="number"
                      min={1}
                      required
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                      className="h-10 rounded-xl bg-[var(--panel)] clar-num tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="inline-goal-monthly" className="text-xs">
                      Monthly saving (₹)
                    </Label>
                    <Input
                      id="inline-goal-monthly"
                      type="number"
                      min={0}
                      value={goalMonthly}
                      onChange={(e) => setGoalMonthly(e.target.value)}
                      className="h-10 rounded-xl bg-[var(--panel)] clar-num tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={savingGoal}
                    className="btn-primary min-h-[38px] rounded-xl px-4"
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    {savingGoal ? 'Saving...' : 'Save goal'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </motion.section>

      {/* 3. Alternatives: Personal first, then GoldCoin & FdCurve illustration */}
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

        {hasPersonalInputs && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-2">In your own numbers</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {numericHours > 0 && (
                <div className="clar-hover rounded-2xl border border-[var(--hairline)] bg-[var(--brand-50)]/45 p-3.5 space-y-1">
                  <p className="text-xs font-medium text-ink-2">Your work time</p>
                  <p className="text-base font-semibold font-display text-ink clar-num tabular-nums">
                    {formatHours(numericHours)}
                  </p>
                </div>
              )}
              {budgetSharePct !== null && (
                <div className="clar-hover rounded-2xl border border-[var(--hairline)] bg-[var(--brand-50)]/45 p-3.5 space-y-1">
                  <p className="text-xs font-medium text-ink-2">Flexible budget share</p>
                  <p className="text-base font-semibold font-display text-ink clar-num tabular-nums">
                    {formatPct(budgetSharePct)}
                  </p>
                </div>
              )}
              {goalEquivalentMonths !== null && (
                <div className="clar-hover rounded-2xl border border-[var(--hairline)] bg-[var(--brand-50)]/45 p-3.5 space-y-1">
                  <p className="text-xs font-medium text-ink-2">Toward {goalName}</p>
                  <p className="text-base font-semibold font-display text-ink clar-num tabular-nums">
                    {goalEquivalentMonths} months of saving
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <p className="text-xs font-semibold text-ink-2">
            Illustrative reference benchmarks (zero verdict weight)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              data-spot=""
              className="clar-hover rounded-2xl border border-[var(--hairline)] bg-[var(--sunken)]/60 p-4 space-y-3 flex flex-col justify-between"
            >
              {gold ? (
                <GoldCoin
                  grams={Number(gold.grams)}
                  inrPerGram={gold.inr_per_gram ? Number(gold.inr_per_gram) : null}
                  tilt={interactiveTilt}
                  size="md"
                />
              ) : (
                <p className="text-sm text-ink-2">{COPY.errors.benchmarkUnavailable}</p>
              )}
              <SourceNote
                source={gold?.source || 'Illustrative benchmark'}
                freshness={gold?.freshness || 'illustrative'}
              />
            </div>

            <div
              data-spot=""
              className="clar-hover rounded-2xl border border-[var(--hairline)] bg-[var(--sunken)]/60 p-4 space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-ink">Fixed deposit growth</p>
                <p className="text-xl font-semibold font-display text-ink clar-num tabular-nums">
                  {fdOneYear
                    ? formatINR(Number(fdOneYear.maturity))
                    : COPY.errors.benchmarkUnavailable}
                  {fdOneYear ? (
                    <span className="text-xs font-sans font-normal text-ink-2 ml-1.5">
                      in 1y ({formatNumberIN(fdOneYear.rate * 100, { maximumFractionDigits: 2 })}%)
                    </span>
                  ) : null}
                </p>
                {(fdThreeYear || fdFiveYear) && (
                  <p className="text-xs text-ink-2 clar-num tabular-nums">
                    {fdThreeYear ? `3y: ${formatINR(Number(fdThreeYear.maturity))}` : ''}
                    {fdThreeYear && fdFiveYear ? ' | ' : ''}
                    {fdFiveYear ? `5y: ${formatINR(Number(fdFiveYear.maturity))}` : ''}
                  </p>
                )}
                <p className="text-[11px] text-ink-3">
                  Quarterly compounding illustration; no tax or charges deducted.
                </p>
              </div>
              <SourceNote
                source={fd?.source || 'Illustrative benchmark'}
                freshness={fd?.freshness || 'illustrative'}
              />
            </div>
          </div>

          {amount > 0 && (
            <FdCurve amount={amount} fd={fd} compact className="mt-1" />
          )}
        </div>
      </motion.section>

      {/* 4. Why we said this (collapsed by default) */}
      <motion.div variants={rise}>
        <ReasonList reasons={result.reasons} defaultOpen={false} />
      </motion.div>

      {/* 5. Outcome recording (signed-in saved check vs guest) */}
      {!hideOutcomePicker && (
        <motion.section
          ref={outcomeSectionRef}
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
                <Button asChild size="sm" variant="outline" className="min-h-[36px] rounded-xl bg-[var(--panel)]">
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
      <div className="space-y-3 pt-2 border-t border-[var(--hairline)]">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            className="flex-1 min-h-[44px] rounded-[12px]"
          >
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
            Check another spend
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setShowHowDecides((p) => !p)}
            aria-expanded={showHowDecides}
            className="min-h-[44px] rounded-[12px] text-ink-2 hover:text-ink"
          >
            <Scale className="mr-2 h-4 w-4" aria-hidden="true" />
            {COPY.howClarDecides.title}
          </Button>
        </div>

        {showHowDecides && (
          <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--panel)] p-4 space-y-2 text-xs text-ink-2">
            <p className="font-semibold text-ink">{COPY.howClarDecides.title}</p>
            <ul className="list-disc pl-4 space-y-1">
              {COPY.howClarDecides.points.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-center text-xs text-ink-3">{COPY.suggestionReminder}</p>
      </div>
    </motion.article>
  );
}
