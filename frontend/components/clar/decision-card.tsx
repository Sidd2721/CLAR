'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  CheckCircle2,
  AlertTriangle,
  PauseCircle,
  HelpCircle,
  Clock,
  Target,
  Coins,
  Landmark,
  RotateCcw,
  WifiOff,
} from 'lucide-react';
import type { Category, Decision, Persona } from '@/lib/api/client';
import { getPersonaConfig } from '@/contexts/PersonaContext';
import { cn } from '@/lib/utils';

export type SpendOutcome = 'Purchased' | 'Delayed' | 'Skip' | 'Undecided';

export interface StoredOutcomeRecord {
  id: string;
  amount: number;
  category: Category;
  decision: Decision;
  outcome: SpendOutcome;
  recordedAt: string;
}

export interface StoredGoal {
  title: string;
  targetAmount: number;
  monthlyContribution: number;
}

export const OUTCOMES_STORAGE_KEY = 'clar_outcomes';
export const GOAL_STORAGE_KEY = 'clar_goal';

interface DecisionCardProps {
  decision: Decision;
  reasons: string[];
  persona: Persona;
  amount?: number;
  category?: Category;
  monthlyIncome?: number;
  goalActive?: boolean;
  pauseSeconds?: number | null;
  timeCost?: { hours: number; label: string } | null;
  timeCostMessage?: string | null;
  benchmarks?: {
    fd?: string;
    gold?: string;
    festival?: string;
    time?: string;
  } | null;
  benchmarksLoading?: boolean;
  benchmarksError?: string | null;
  onShowReasons: () => void;
  onReset: () => void;
}

const VERDICT_STYLES: Record<
  Decision,
  {
    cardClass: string;
    badgeClass: string;
    iconWrap: string;
  }
> = {
  ALLOW: {
    cardClass:
      'border-[var(--verdict-allow-border)] bg-[var(--verdict-allow-bg)]',
    badgeClass:
      'bg-[var(--verdict-allow)] text-white border-transparent',
    iconWrap: 'bg-[var(--verdict-allow)]/15 text-[var(--verdict-allow)]',
  },
  WARN: {
    cardClass:
      'border-[var(--verdict-warn-border)] bg-[var(--verdict-warn-bg)]',
    badgeClass:
      'bg-[var(--verdict-warn)] text-white border-transparent',
    iconWrap: 'bg-[var(--verdict-warn)]/15 text-[var(--verdict-warn)]',
  },
  REFLECT: {
    cardClass:
      'border-[var(--verdict-reflect-border)] bg-[var(--verdict-reflect-bg)]',
    badgeClass:
      'bg-[var(--verdict-reflect)] text-white border-transparent',
    iconWrap: 'bg-[var(--verdict-reflect)]/15 text-[var(--verdict-reflect)]',
  },
};

const CATEGORY_LABELS: Record<string, string> = {
  food: 'Food & Dining',
  shopping: 'Shopping',
  travel: 'Travel',
  entertainment: 'Entertainment',
  utilities: 'Utilities & Bills',
  other: 'Other',
  transport: 'Transport',
  health: 'Health',
};

function formatINR(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

function DecisionIcon({ decision }: { decision: Decision }) {
  const cls = 'h-7 w-7';
  switch (decision) {
    case 'ALLOW':
      return <CheckCircle2 className={cls} aria-hidden="true" />;
    case 'WARN':
      return <AlertTriangle className={cls} aria-hidden="true" />;
    case 'REFLECT':
      return <PauseCircle className={cls} aria-hidden="true" />;
  }
}

export function DecisionCard({
  decision,
  reasons,
  persona,
  amount = 0,
  category = 'other',
  monthlyIncome = 0,
  goalActive = false,
  pauseSeconds = null,
  timeCost = null,
  timeCostMessage = null,
  benchmarks = null,
  benchmarksLoading = false,
  benchmarksError = null,
  onShowReasons,
  onReset,
}: DecisionCardProps) {
  const personaConfig = getPersonaConfig(persona);
  const styles = VERDICT_STYLES[decision];

  const [recordedOutcome, setRecordedOutcome] = useState<SpendOutcome | null>(null);
  const [savedGoal, setSavedGoal] = useState<StoredGoal | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(GOAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredGoal;
        if (parsed && parsed.title && parsed.monthlyContribution > 0) {
          setSavedGoal(parsed);
        }
      }
    } catch {
      // ignore malformed local goal
    }
  }, []);

  const handleRecordOutcome = (outcome: SpendOutcome) => {
    setRecordedOutcome(outcome);
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(OUTCOMES_STORAGE_KEY);
      const existing: StoredOutcomeRecord[] = raw ? JSON.parse(raw) : [];
      const next: StoredOutcomeRecord[] = [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          amount,
          category,
          decision,
          outcome,
          recordedAt: new Date().toISOString(),
        },
        ...existing,
      ].slice(0, 100);
      localStorage.setItem(OUTCOMES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  // Awareness calculations
  const incomeSharePct =
    monthlyIncome > 0 && amount > 0
      ? ((amount / monthlyIncome) * 100).toFixed(1)
      : null;

  // Alignment calculation
  const goalDelayMonths =
    goalActive && amount > 0
      ? savedGoal && savedGoal.monthlyContribution > 0
        ? (amount / savedGoal.monthlyContribution).toFixed(1)
        : monthlyIncome > 0
          ? (amount / (monthlyIncome * 0.2)).toFixed(1)
          : null
      : null;

  // Alternatives calculations (deterministic illustrations with assumptions stated)
  const indicativeGoldPerGram = 7500;
  const goldGrams = amount > 0 ? (amount / indicativeGoldPerGram).toFixed(3) : null;
  const fdAnnualRate = 0.065;
  const fdOneYearGain = amount > 0 ? Math.round(amount * fdAnnualRate) : 0;
  const fdOneYearTotal = amount + fdOneYearGain;

  const outcomeOptions: SpendOutcome[] = [
    'Purchased',
    'Delayed',
    'Skip',
    'Undecided',
  ];

  return (
    <Card className={cn('border-2 shadow-xl overflow-hidden clar-fade-up', styles.cardClass)}>
      {/* Top: Amount, Category & Verdict */}
      <CardHeader className="pb-4 border-b border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            {amount > 0 && (
              <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
                {formatINR(amount)}
              </span>
            )}
            <Badge variant="outline" className="bg-card/80">
              {CATEGORY_LABELS[category] ?? category}
            </Badge>
          </div>
          <Badge className={cn('text-xs font-semibold px-2.5 py-1', styles.badgeClass)}>
            {decision}
          </Badge>
        </div>

        <div className="flex items-start gap-3">
          <div
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
              styles.iconWrap
            )}
          >
            <DecisionIcon decision={decision} />
          </div>
          <div>
            <CardTitle className="text-xl font-semibold text-foreground">
              {personaConfig.decisionLabels[decision]}
            </CardTitle>
            <CardDescription className="text-sm mt-1 text-muted-foreground">
              {personaConfig.decisionDescriptions[decision]}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-5 pt-5 bg-card/70">
        {/* 1. Awareness */}
        <section aria-label="Awareness" className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-accent" />
            Awareness
          </h3>
          <div className="rounded-lg border border-border bg-card p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium text-foreground">
                {timeCost
                  ? timeCost.label
                  : timeCostMessage || 'Work-hour cost unavailable'}
              </span>
              {incomeSharePct && (
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-foreground">
                  {incomeSharePct}% of monthly income
                </span>
              )}
            </div>
            {timeCost && (
              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-accent transition-all"
                    style={{
                      width: `${Math.min(100, (timeCost.hours / 8) * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Compared against an 8-hour workday
                </p>
              </div>
            )}
            {pauseSeconds !== null && (
              <p className="text-xs text-muted-foreground">
                You paused for {pauseSeconds}s before evaluating this spend.
              </p>
            )}
          </div>
        </section>

        {/* 2. Alignment */}
        <section aria-label="Alignment" className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-accent" />
            Alignment
          </h3>
          <div className="rounded-lg border border-border bg-card p-3.5 text-sm">
            {goalActive && goalDelayMonths ? (
              <p className="text-foreground">
                {savedGoal
                  ? `Funded from your "${savedGoal.title}" goal: this moves your goal back about ${goalDelayMonths} months.`
                  : `With an active savings goal: this equals about ${goalDelayMonths} months of a 20% monthly savings allocation.`}
              </p>
            ) : (
              <p className="text-muted-foreground">
                No active savings goal linked. Set a goal on the Dashboard to see exact timeline impact.
              </p>
            )}
          </div>
        </section>

        {/* 3. Alternatives */}
        <section aria-label="Alternatives" className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Coins className="h-3.5 w-3.5 text-accent" />
            Alternatives
          </h3>
          <div className="rounded-lg border border-border bg-card p-3.5 space-y-2.5 text-sm">
            {benchmarksLoading ? (
              <p className="text-xs text-muted-foreground">
                Loading benchmark comparisons…
              </p>
            ) : benchmarksError ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <WifiOff className="h-4 w-4 shrink-0" />
                <span>
                  Live benchmark provider unavailable — showing deterministic local illustrations.
                </span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-md bg-muted/60 p-2.5 space-y-1">
                <div className="flex items-center gap-1.5 font-medium text-foreground">
                  <Coins className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  Gold Equivalent
                </div>
                <p className="text-xs text-muted-foreground">
                  {goldGrams
                    ? `~${goldGrams} g of 24K gold (at ₹${indicativeGoldPerGram.toLocaleString('en-IN')}/g indicative)`
                    : benchmarks?.gold || 'Gold illustration unavailable'}
                </p>
              </div>

              <div className="rounded-md bg-muted/60 p-2.5 space-y-1">
                <div className="flex items-center gap-1.5 font-medium text-foreground">
                  <Landmark className="h-4 w-4 text-accent" />
                  Fixed Deposit (1 yr)
                </div>
                <p className="text-xs text-muted-foreground">
                  {amount > 0
                    ? `${formatINR(fdOneYearTotal)} (+${formatINR(fdOneYearGain)} at 6.5% p.a., pre-tax)`
                    : benchmarks?.fd || 'FD illustration unavailable'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Record Outcome */}
        <section aria-label="Record outcome" className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Record Your Choice
            </h3>
            {recordedOutcome && (
              <Badge variant="secondary" className="text-xs">
                Recorded: {recordedOutcome}
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {outcomeOptions.map((option) => (
              <Button
                key={option}
                type="button"
                size="sm"
                variant={recordedOutcome === option ? 'default' : 'outline'}
                onClick={() => handleRecordOutcome(option)}
                className="w-full"
              >
                {option}
              </Button>
            ))}
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border/60">
          {reasons.length > 0 && (
            <Button
              variant="outline"
              onClick={onShowReasons}
              className="flex-1 bg-card"
            >
              <HelpCircle className="mr-2 h-4 w-4" />
              Why this decision? ({reasons.length})
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={onReset}
            className="flex-1 text-muted-foreground"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Check Another Spend
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          {personaConfig.encouragement}
        </p>
      </CardContent>
    </Card>
  );
}
