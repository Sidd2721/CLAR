'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useReducedMotion } from 'motion/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookmarkPlus,
  FlaskConical,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { Banner } from '@/components/clar/banner';
import {
  IntentForm,
  type IntentFormSubmitPayload,
} from '@/components/clar/intent-form';
import { DecisionCard, GUEST_GOAL_DRAFT_KEY } from '@/components/clar/decision-card';
import { PersonaToggle } from '@/components/clar/persona-toggle';
import { ErrorState } from '@/components/clar/error-state';
import { Vessel } from '@/components/clar/vessel';
import { LiquidButton } from '@/components/clar/liquid-button';
import {
  ChartFrame,
  GlassTip,
  LiquidChartCursor,
  clarLiquidAreaGrad,
  useChartTokens,
} from '@/components/clar/chart-frame';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { usePersona } from '@/contexts/PersonaContext';
import {
  fetchActiveGoal,
  fetchPracticeScenarios,
  removePracticeScenario,
  runGuestCheck,
  runSandboxCompute,
  saveGoalToApi,
  savePracticeScenario,
  useSession,
} from '@/contexts/SessionContext';
import {
  APIError,
  getCategories,
  getToken,
  type Category,
  type SandboxComputeResponse,
  type SandboxKind,
  type SimulateResponse,
} from '@/lib/api/client';
import { useFxConfig } from '@/lib/motion';
import { formatDateShort, formatINR } from '@/lib/format';

interface PracticeAssumptions {
  monthlyIncome: number;
  hourlyEarnings: number;
  orderCost: number;
  impulseCost: number;
}

const DEFAULT_ASSUMPTIONS: PracticeAssumptions = {
  monthlyIncome: 40000,
  hourlyEarnings: 250,
  orderCost: 350,
  impulseCost: 1500,
};

const LOCAL_EXPERIMENTS_KEY = 'clar_practice_experiments';

interface LocalExperiment {
  id: string;
  name: string;
  amount: number;
  created_at: string;
}

interface ScenarioStarter {
  id: string;
  kind: SandboxKind;
  title: string;
  description: string;
  unitLabel: string;
  category: Category;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  toMonthlyAmount: (val: number, a: PracticeAssumptions) => number;
  formatValue: (val: number, a: PracticeAssumptions) => string;
}

const SCENARIO_STARTERS: ScenarioStarter[] = [
  {
    id: 'food-delivery',
    kind: 'reduce_spends',
    title: 'Order food less often',
    description: 'Skip a few delivery orders each week and pack or cook instead.',
    unitLabel: 'Skipped orders / week',
    category: 'food',
    min: 1,
    max: 7,
    step: 1,
    defaultValue: 2,
    toMonthlyAmount: (val, a) => val * a.orderCost * 4,
    formatValue: (val, a) =>
      `${val} ${val === 1 ? 'order' : 'orders'}/week (~${formatINR(a.orderCost)} each)`,
  },
  {
    id: 'subscription',
    kind: 'cancel_subscription',
    title: 'Cancel a subscription',
    description: 'Pause an unused streaming, fitness, or app plan.',
    unitLabel: 'Monthly plan cost',
    category: 'entertainment',
    min: 199,
    max: 2500,
    step: 100,
    defaultValue: 499,
    toMonthlyAmount: (val) => val,
    formatValue: (val) => `${formatINR(val)} / month`,
  },
  {
    id: 'wait-before-buying',
    kind: 'delay_purchase',
    title: 'Wait before buying',
    description: 'Sleep on impulse buys for 48 hours so fewer items reach checkout.',
    unitLabel: 'Impulse buys skipped / month',
    category: 'shopping',
    min: 1,
    max: 10,
    step: 1,
    defaultValue: 2,
    toMonthlyAmount: (val, a) => val * a.impulseCost,
    formatValue: (val, a) =>
      `${val} ${val === 1 ? 'item' : 'items'}/month (~${formatINR(a.impulseCost)} each)`,
  },
  {
    id: 'save-more',
    kind: 'save_more',
    title: 'Save more each month',
    description: 'Move a fixed amount into your goal on payday before spending.',
    unitLabel: 'Extra saved / month',
    category: 'other',
    min: 500,
    max: 20000,
    step: 500,
    defaultValue: 2500,
    toMonthlyAmount: (val) => val,
    formatValue: (val) => `${formatINR(val)} / month`,
  },
];

function DeleteScenarioDialog({
  name,
  onConfirm,
}: {
  name: string;
  onConfirm: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Delete ${name}`}
          className="min-h-[38px] min-w-[38px] text-[var(--verdict-reflect)] hover:text-[var(--verdict-reflect)] shrink-0"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Remove saved experiment</DialogTitle>
          <DialogDescription>
            Delete &ldquo;{name}&rdquo; from your saved Practice experiments.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="min-h-[42px] rounded-[12px]">
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            loading={busy}
            loadingLabel="Removing experiment"
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                setOpen(false);
              } finally {
                setBusy(false);
              }
            }}
            className="min-h-[42px]"
          >
            Remove experiment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function PracticePage() {
  const queryClient = useQueryClient();
  const { persona } = usePersona();
  const { isSignedIn, handleSessionExpired } = useSession();
  const { isOff } = useFxConfig();
  const prefersReducedMotion = useReducedMotion();
  const chartTokens = useChartTokens();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    document.title = 'Practice — CLAR';
    try {
      const raw = localStorage.getItem(LOCAL_EXPERIMENTS_KEY);
      if (raw) setLocalExperiments(JSON.parse(raw) as LocalExperiment[]);
    } catch {
      // ignore storage read error
    }
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));

  const [assumptions, setAssumptions] = useState<PracticeAssumptions>(DEFAULT_ASSUMPTIONS);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const [scenarioValues, setScenarioValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(SCENARIO_STARTERS.map((s) => [s.id, s.defaultValue]))
  );
  const [projectionsMap, setProjectionsMap] = useState<
    Record<string, SandboxComputeResponse['projections']>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [localExperiments, setLocalExperiments] = useState<LocalExperiment[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCategory, setLastCategory] = useState<Category>('food');
  const [lastHourly, setLastHourly] = useState<number>(250);
  const [isEssential, setIsEssential] = useState(false);
  const [result, setResult] = useState<SimulateResponse | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });

  const savedQuery = useQuery({
    queryKey: ['sandbox-scenarios'],
    queryFn: fetchPracticeScenarios,
    enabled: hasToken,
    staleTime: 30_000,
  });

  const activeGoalQuery = useQuery({
    queryKey: ['active-goal'],
    queryFn: fetchActiveGoal,
    enabled: hasToken,
    staleTime: 30_000,
  });

  // Debounced stateless compute via /api/sandbox/compute (never writes to History)
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      Promise.all(
        SCENARIO_STARTERS.map(async (s) => {
          const monthlyAmount = s.toMonthlyAmount(
            scenarioValues[s.id] ?? s.defaultValue,
            assumptions
          );
          const res = await runSandboxCompute({
            kind: s.kind,
            amount: monthlyAmount,
            category: s.category,
            monthly_income: assumptions.monthlyIncome,
            monthly_saving: s.kind === 'save_more' ? monthlyAmount : 0,
          });
          return [s.id, res.projections] as const;
        })
      )
        .then((entries) => {
          if (active) setProjectionsMap(Object.fromEntries(entries));
        })
        .catch(() => {
          // Fallback arithmetic displays cleanly while offline
        });
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [scenarioValues, assumptions]);

  const handleSaveExperiment = async (starter: ScenarioStarter) => {
    const val = scenarioValues[starter.id] ?? starter.defaultValue;
    const monthly = starter.toMonthlyAmount(val, assumptions);
    const label = `${starter.title} (${starter.formatValue(val, assumptions)})`;

    if (!hasToken) {
      const next: LocalExperiment[] = [
        {
          id: `local-${Date.now()}`,
          name: label,
          amount: monthly,
          created_at: new Date().toISOString(),
        },
        ...localExperiments,
      ].slice(0, 10);
      setLocalExperiments(next);
      try {
        localStorage.setItem(LOCAL_EXPERIMENTS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      toast.success('Experiment saved in this browser.');
      return;
    }

    setSavingId(starter.id);
    try {
      const projections = projectionsMap[starter.id] ?? {
        '1m': { saved: monthly },
        '3m': { saved: monthly * 3 },
        '6m': { saved: monthly * 6 },
        '12m': { saved: monthly * 12 },
      };
      await savePracticeScenario({
        name: label,
        kind: starter.kind,
        amount: monthly,
        category: starter.category,
        inputs: { sliderValue: val, monthly, assumptions },
        projections,
      });
      await queryClient.invalidateQueries({ queryKey: ['sandbox-scenarios'] });
      toast.success('Experiment saved.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error('Could not save experiment.');
    } finally {
      setSavingId(null);
    }
  };

  const handleApplyToGoal = async (starter: ScenarioStarter) => {
    const val = scenarioValues[starter.id] ?? starter.defaultValue;
    const monthly = starter.toMonthlyAmount(val, assumptions);

    if (!hasToken) {
      try {
        localStorage.setItem(
          GUEST_GOAL_DRAFT_KEY,
          JSON.stringify({
            title: `${starter.title} goal`,
            target_amount: Math.max(monthly * 12, 25000),
            saved_amount: 0,
            monthly_contribution: monthly,
          })
        );
      } catch {
        // ignore storage errors
      }
      toast.success(`Saved ${formatINR(monthly)}/month toward your browser goal draft.`);
      return;
    }

    setApplyingId(starter.id);
    try {
      const activeGoal = activeGoalQuery.data;
      if (activeGoal) {
        const nextMonthly = Math.max(0, activeGoal.monthly_contribution) + monthly;
        await saveGoalToApi({
          id: activeGoal.id,
          title: activeGoal.title,
          target_amount: activeGoal.target_amount,
          saved_amount: activeGoal.saved_amount,
          monthly_contribution: nextMonthly,
          is_active: true,
        });
        await queryClient.invalidateQueries({ queryKey: ['goals'] });
        await queryClient.invalidateQueries({ queryKey: ['active-goal'] });
        await queryClient.invalidateQueries({ queryKey: ['goal-impact'] });
        toast.success(`Added ${formatINR(monthly)}/month to "${activeGoal.title}".`);
      } else {
        await saveGoalToApi({
          title: `${starter.title} goal`,
          target_amount: Math.max(monthly * 12, 25000),
          saved_amount: 0,
          monthly_contribution: monthly,
          is_active: true,
        });
        await queryClient.invalidateQueries({ queryKey: ['goals'] });
        await queryClient.invalidateQueries({ queryKey: ['active-goal'] });
        toast.success(`Created active goal saving ${formatINR(monthly)}/month.`);
      }
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error('Could not apply saving to your goal.');
    } finally {
      setApplyingId(null);
    }
  };

  const handleDeleteSaved = async (id: string, isLocal = false) => {
    if (isLocal) {
      const next = localExperiments.filter((x) => x.id !== id);
      setLocalExperiments(next);
      try {
        localStorage.setItem(LOCAL_EXPERIMENTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      toast.success('Experiment removed.');
      return;
    }

    try {
      await removePracticeScenario(id);
      await queryClient.invalidateQueries({ queryKey: ['sandbox-scenarios'] });
      toast.success('Experiment removed.');
    } catch {
      toast.error('Could not remove experiment.');
    }
  };

  const handleTrySpend = async ({
    amount,
    category,
    isEssential: essential,
    numbers,
  }: IntentFormSubmitPayload) => {
    setIsLoading(true);
    setError(null);
    setLastCategory(category);
    setLastHourly(numbers.hourly_earnings);
    setIsEssential(essential);

    try {
      // Strictly call /api/simulate/guest so Practice mode NEVER writes to history
      const sim = await runGuestCheck({
        amount,
        category,
        is_essential: essential,
        monthly_income: numbers.monthly_income,
        hourly_earnings: numbers.hourly_earnings,
        discretionary_budget: numbers.discretionary_budget,
        spends_per_day: numbers.spends_per_day,
        small_spend_total: numbers.small_spend_total,
      });
      setResult(sim);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Practice check failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const resetTry = () => {
    setResult(null);
    setError(null);
  };

  const totalMonthlyPractice = SCENARIO_STARTERS.reduce(
    (sum, s) => sum + s.toMonthlyAmount(scenarioValues[s.id] ?? s.defaultValue, assumptions),
    0
  );
  const vesselSharePct = Math.min(
    100,
    Math.max(8, Math.round((totalMonthlyPractice / Math.max(assumptions.monthlyIncome, 1)) * 100))
  );

  // Live projection curve reshaped immediately by droplet sliders & synced with /api/sandbox/compute
  const liveProjectionCurve = useMemo(() => {
    const horizons = [
      { key: '1m', label: '1 month', mult: 1 },
      { key: '3m', label: '3 months', mult: 3 },
      { key: '6m', label: '6 months', mult: 6 },
      { key: '12m', label: '12 months', mult: 12 },
    ] as const;

    return horizons.map((h) => {
      const combined = SCENARIO_STARTERS.reduce((acc, s) => {
        const proj = projectionsMap[s.id] as Record<string, { saved?: number }> | undefined;
        const monthly = s.toMonthlyAmount(scenarioValues[s.id] ?? s.defaultValue, assumptions);
        return acc + Number(proj?.[h.key]?.saved ?? monthly * h.mult);
      }, 0);
      return {
        horizon: h.label,
        saved: Math.round(combined),
      };
    });
  }, [projectionsMap, scenarioValues, assumptions]);

  const projectionTableRows = useMemo(
    () =>
      liveProjectionCurve.map((row) => ({
        id: row.horizon,
        cells: [row.horizon, formatINR(row.saved)],
      })),
    [liveProjectionCurve]
  );

  const shouldAnimateChart = !isOff && !prefersReducedMotion;

  return (
    <PageShell
      title="Practice"
      subtitle="Drafting room for testing habit illustrations and hypothetical spends. Nothing here changes anything in History."
      action={
        <div className="flex flex-wrap items-center gap-2.5">
          <Dialog open={assumptionsOpen} onOpenChange={setAssumptionsOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="min-h-[42px] rounded-[12px]"
              >
                <SlidersHorizontal
                  className="mr-2 h-4 w-4 text-[var(--brand-text)]"
                  aria-hidden="true"
                />
                Assumptions
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Practice assumptions</DialogTitle>
                <DialogDescription>
                  Example, editable baseline numbers used by the habit shift sliders. Changing these never alters your saved profile.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="assump-income">Monthly income (₹)</Label>
                    <span className="text-[11px] text-[var(--ink-3)]">Example, editable</span>
                  </div>
                  <Input
                    id="assump-income"
                    type="number"
                    min={1000}
                    value={assumptions.monthlyIncome}
                    onChange={(e) =>
                      setAssumptions((p) => ({
                        ...p,
                        monthlyIncome: Math.max(1, Number(e.target.value) || 0),
                      }))
                    }
                    className="h-11 rounded-[10px] clar-num tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="assump-order">Average delivery order (₹)</Label>
                    <span className="text-[11px] text-[var(--ink-3)]">Example, editable</span>
                  </div>
                  <Input
                    id="assump-order"
                    type="number"
                    min={50}
                    value={assumptions.orderCost}
                    onChange={(e) =>
                      setAssumptions((p) => ({
                        ...p,
                        orderCost: Math.max(1, Number(e.target.value) || 0),
                      }))
                    }
                    className="h-11 rounded-[10px] clar-num tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="assump-impulse">Average impulse item (₹)</Label>
                    <span className="text-[11px] text-[var(--ink-3)]">Example, editable</span>
                  </div>
                  <Input
                    id="assump-impulse"
                    type="number"
                    min={100}
                    value={assumptions.impulseCost}
                    onChange={(e) =>
                      setAssumptions((p) => ({
                        ...p,
                        impulseCost: Math.max(1, Number(e.target.value) || 0),
                      }))
                    }
                    className="h-11 rounded-[10px] clar-num tabular-nums"
                  />
                </div>
              </div>

              <DialogFooter className="flex flex-row gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAssumptions(DEFAULT_ASSUMPTIONS)}
                  className="min-h-[42px] rounded-[12px]"
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Reset defaults
                </Button>
                <LiquidButton
                  type="button"
                  onClick={() => setAssumptionsOpen(false)}
                  className="flex-1 min-h-[42px]"
                >
                  Done
                </LiquidButton>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <div className="inline-flex items-center gap-2 rounded-full border border-dashed border-[var(--brand-btn)]/50 bg-[var(--panel)] px-3.5 py-1.5 text-xs font-medium text-[var(--brand-text)]">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Isolated practice
          </div>
        </div>
      }
    >
      <Banner
        variant="practice"
        title="Practice changes nothing in History"
        action={
          <div className="flex items-center gap-3">
            <Vessel
              level={vesselSharePct}
              hue="brand"
              label="Monthly saving rate"
              valueText={`${vesselSharePct}%`}
              size="sm"
              showLabel={false}
            />
          </div>
        }
      >
        Checks and sliders here are stateless and never write to your real spending history. Combined
        illustrative saving across sliders:{' '}
        <strong className="clar-num tabular-nums text-[var(--ink)]">
          {formatINR(totalMonthlyPractice)}/month
        </strong>{' '}
        (based on <span className="font-medium text-[var(--ink)]">Example, editable</span>{' '}
        assumptions: {formatINR(assumptions.monthlyIncome)}/mo).
      </Banner>

      {/* Live Projection Liquid Area Chart reshaped by droplet sliders */}
      <Reveal>
        <ChartFrame
          title="Combined practice projection"
          description="Live 12-month savings curve computed via /api/sandbox/compute as you move the sliders."
          accessibleSummary={liveProjectionCurve
            .map((r) => `${r.horizon}: ${formatINR(r.saved)}`)
            .join(', ')}
          height={232}
          tableColumns={['Horizon', 'Projected savings']}
          tableRows={projectionTableRows}
          tableCaption="Practice projected savings across 1 to 12 months"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={liveProjectionCurve}
              margin={{ top: 16, right: 16, left: 6, bottom: 4 }}
            >
              <CartesianGrid
                vertical={false}
                stroke={chartTokens.hairline}
                strokeOpacity={0.65}
              />
              <XAxis
                dataKey="horizon"
                tick={{ fill: chartTokens.ink2, fontSize: 12 }}
                axisLine={{ stroke: chartTokens.hairline }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: chartTokens.ink2, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={64}
                tickFormatter={(val) => `₹${Math.round(Number(val) / 1000)}k`}
              />
              <Tooltip
                cursor={<LiquidChartCursor color={chartTokens.brandB} />}
                content={<GlassTip formatValue={(v) => formatINR(Number(v))} />}
              />
              <Area
                type="monotone"
                dataKey="saved"
                stroke={chartTokens.brandA}
                strokeWidth={2.5}
                fill={clarLiquidAreaGrad()}
                filter="url(#clarAreaGlow)"
                isAnimationActive={shouldAnimateChart}
                animationDuration={320}
                activeDot={{
                  r: 5,
                  fill: chartTokens.brandB,
                  stroke: chartTokens.panel,
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartFrame>
      </Reveal>

      {/* Scenario Starters with Droplet Sliders + Numeric Inputs */}
      <Reveal>
        <section aria-label="Habit scenarios" className="space-y-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold font-display text-[var(--ink)]">
                Habit shift illustrations
              </h2>
              <span className="rounded-full border border-[var(--hairline)] bg-[var(--sunken)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-2)]">
                Example, editable
              </span>
            </div>
            <p className="text-sm text-[var(--ink-2)]">
              Adjust the droplet sliders or type exact numbers to reshape the projection curve live.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SCENARIO_STARTERS.map((starter) => {
              const val = scenarioValues[starter.id] ?? starter.defaultValue;
              const monthly = starter.toMonthlyAmount(val, assumptions);
              const backendProj = projectionsMap[starter.id] as
                | Record<string, { saved?: number }>
                | undefined;
              return (
                <Card
                  key={starter.id}
                  tier="panel"
                  spotlight
                  className="border-dashed border-[var(--brand-btn)]/40"
                >
                  <CardContent className="pt-1 space-y-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold font-display text-[var(--ink)]">
                          {starter.title}
                        </h3>
                        <span className="rounded-full bg-[var(--sunken)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-2)]">
                          Example, editable
                        </span>
                      </div>
                      <p className="text-sm text-[var(--ink-2)]">{starter.description}</p>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--ink-2)]">{starter.unitLabel}</span>
                        <span className="font-medium text-[var(--ink)] clar-num tabular-nums">
                          {starter.formatValue(val, assumptions)}
                        </span>
                      </div>
                      <Slider
                        aria-label={starter.title}
                        showNumericInput
                        numericInputLabel={`${starter.title} value`}
                        min={starter.min}
                        max={starter.max}
                        step={starter.step}
                        value={[val]}
                        onValueChange={(next) =>
                          setScenarioValues((prev) => ({
                            ...prev,
                            [starter.id]: next[0] ?? starter.defaultValue,
                          }))
                        }
                      />
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-3 border-t border-dashed border-[var(--hairline)] text-center clar-num tabular-nums">
                      {(['1m', '3m', '6m', '12m'] as const).map((horizon, i) => {
                        const monthsMult = [1, 3, 6, 12][i];
                        const saved = backendProj?.[horizon]?.saved ?? monthly * monthsMult;
                        return (
                          <div
                            key={horizon}
                            className="space-y-0.5 rounded-[10px] bg-[var(--sunken)]/60 py-2"
                          >
                            <p className="text-xs text-[var(--ink-2)]">
                              {monthsMult} {monthsMult === 1 ? 'mo' : 'mos'}
                            </p>
                            <p className="text-sm font-semibold text-[var(--ink)]">
                              {formatINR(Number(saved))}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-dashed border-[var(--hairline)]">
                      <LiquidButton
                        type="button"
                        liquidTone="surface"
                        size="sm"
                        loading={savingId === starter.id}
                        loadingLabel="Saving experiment"
                        onClick={() => handleSaveExperiment(starter)}
                        className="min-h-[38px]"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Save this experiment
                      </LiquidButton>

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={applyingId === starter.id}
                        loadingLabel="Applying to goal"
                        onClick={() => handleApplyToGoal(starter)}
                        className="min-h-[38px] rounded-[10px]"
                      >
                        <Target
                          className="h-3.5 w-3.5 text-[var(--brand-text)]"
                          aria-hidden="true"
                        />
                        Apply this saving to a goal
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </Reveal>

      {((hasToken && (savedQuery.data?.length ?? 0) > 0) ||
        (!hasToken && localExperiments.length > 0)) && (
        <Reveal>
          <section aria-label="Saved practice scenarios" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold font-display text-[var(--ink)]">
                Saved experiments
              </h2>
              {!hasToken && (
                <Link
                  href="/login?next=/sandbox"
                  className="text-xs font-medium text-[var(--brand-text)] hover:underline"
                >
                  Sign in to sync across devices
                </Link>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(hasToken ? savedQuery.data! : localExperiments).map((item) => (
                <div
                  key={item.id}
                  className="clar-row-hover rounded-[14px] border border-dashed border-[var(--hairline)] bg-[var(--panel)] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-[var(--ink)] truncate">{item.name}</p>
                    <p className="text-xs text-[var(--ink-2)] clar-num tabular-nums">
                      {formatINR(item.amount)}/month, saved {formatDateShort(item.created_at)}
                    </p>
                  </div>
                  <DeleteScenarioDialog
                    name={item.name}
                    onConfirm={() => handleDeleteSaved(item.id, !hasToken)}
                  />
                </div>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* Free-form Try a spend */}
      <Reveal>
        <section aria-label="Try a spend" className="max-w-[680px] space-y-5 pt-2">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold font-display text-[var(--ink)]">
              Try a spend
            </h2>
            <p className="text-sm text-[var(--ink-2)]">
              Runs the exact same deterministic five-rule engine without saving to your check history.
            </p>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={resetTry} />
          ) : result ? (
            <DecisionCard
              result={result}
              category={lastCategory}
              hourlyIncome={lastHourly}
              isEssential={isEssential}
              onReset={resetTry}
              hideOutcomePicker
            />
          ) : (
            <div className="space-y-5 rounded-[20px] border border-dashed border-[var(--brand-btn)]/40 bg-[var(--panel)] p-5 sm:p-6 shadow-[var(--shadow-sm)]">
              <PersonaToggle />
              <IntentForm
                persona={persona}
                categories={categoriesQuery.data}
                onSubmit={handleTrySpend}
                isLoading={isLoading}
                submitLabel="Try this spend"
                hideYourNumbersCollapse
                stickyMobileSubmit={false}
              />
            </div>
          )}
        </section>
      </Reveal>
    </PageShell>
  );
}
