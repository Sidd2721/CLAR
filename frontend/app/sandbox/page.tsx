'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookmarkPlus, FlaskConical, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { Banner } from '@/components/clar/banner';
import {
  IntentForm,
  type IntentFormSubmitPayload,
} from '@/components/clar/intent-form';
import { DecisionCard } from '@/components/clar/decision-card';
import { PersonaToggle } from '@/components/clar/persona-toggle';
import { ErrorState } from '@/components/clar/error-state';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';

import { usePersona } from '@/contexts/PersonaContext';
import {
  fetchPracticeScenarios,
  removePracticeScenario,
  runGuestCheck,
  runSandboxCompute,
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
import { formatDateShort, formatINR } from '@/lib/format';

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
  toMonthlyAmount: (val: number) => number;
  formatValue: (val: number) => string;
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
    toMonthlyAmount: (val) => val * 350 * 4,
    formatValue: (val) => `${val} ${val === 1 ? 'order' : 'orders'}/week (~₹350 each)`,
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
    toMonthlyAmount: (val) => val * 1500,
    formatValue: (val) => `${val} ${val === 1 ? 'item' : 'items'}/month (~₹1,500 each)`,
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

export default function PracticePage() {
  const queryClient = useQueryClient();
  const { persona } = usePersona();
  const { isSignedIn, handleSessionExpired } = useSession();
  const hasToken = isSignedIn || (typeof window !== 'undefined' && Boolean(getToken()));

  const [scenarioValues, setScenarioValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(SCENARIO_STARTERS.map((s) => [s.id, s.defaultValue]))
  );
  const [projectionsMap, setProjectionsMap] = useState<
    Record<string, SandboxComputeResponse['projections']>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);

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

  // Fetch initial sandbox projections from backend /api/sandbox/compute
  useEffect(() => {
    let active = true;
    Promise.all(
      SCENARIO_STARTERS.map(async (s) => {
        const monthlyAmount = s.toMonthlyAmount(scenarioValues[s.id] ?? s.defaultValue);
        const res = await runSandboxCompute({
          kind: s.kind,
          amount: monthlyAmount,
          category: s.category,
          monthly_income: 40000,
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
    return () => {
      active = false;
    };
  }, [scenarioValues]);

  const handleSaveScenario = async (starter: ScenarioStarter) => {
    if (!hasToken) {
      toast.info('Sign in to save practice scenarios to your notebook.');
      return;
    }
    const val = scenarioValues[starter.id] ?? starter.defaultValue;
    const monthly = starter.toMonthlyAmount(val);
    setSavingId(starter.id);
    try {
      const projections = projectionsMap[starter.id] ?? {
        '1m': { saved: monthly },
        '3m': { saved: monthly * 3 },
        '6m': { saved: monthly * 6 },
        '12m': { saved: monthly * 12 },
      };
      await savePracticeScenario({
        name: `${starter.title} (${starter.formatValue(val)})`,
        kind: starter.kind,
        amount: monthly,
        category: starter.category,
        inputs: { sliderValue: val, monthly },
        projections,
      });
      await queryClient.invalidateQueries({ queryKey: ['sandbox-scenarios'] });
      toast.success('Scenario saved.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error('Could not save scenario.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await removePracticeScenario(id);
      await queryClient.invalidateQueries({ queryKey: ['sandbox-scenarios'] });
      toast.success('Scenario removed.');
    } catch {
      toast.error('Could not delete scenario.');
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

  return (
    <div className="min-h-screen bg-[var(--practice-bg)] text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-24 md:pb-12">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          <Banner variant="practice">
            Practice mode. Checks here never save to your real spending history.
          </Banner>

          <header className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <FlaskConical className="h-6 w-6 text-[var(--clarity)] shrink-0" aria-hidden="true" />
              <h1 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
                Practice
              </h1>
            </div>
            <p className="text-base text-muted-foreground max-w-2xl">
              Explore habit shifts with backend sandbox projections or try any spend freely
              without affecting your real check log.
            </p>
          </header>

          {/* Scenario Starters */}
          <section aria-label="Habit scenarios" className="space-y-4">
            <h2 className="text-xl font-semibold font-display text-foreground">
              What a small habit shift adds up to
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SCENARIO_STARTERS.map((starter) => {
                const val = scenarioValues[starter.id] ?? starter.defaultValue;
                const monthly = starter.toMonthlyAmount(val);
                const backendProj = projectionsMap[starter.id] as
                  | Record<string, { saved?: number }>
                  | undefined;
                return (
                  <div
                    key={starter.id}
                    className="rounded-[16px] border border-dashed border-border bg-card p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h3 className="text-base font-semibold font-display text-foreground">
                          {starter.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">{starter.description}</p>
                      </div>
                      {hasToken && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={savingId === starter.id}
                          onClick={() => handleSaveScenario(starter)}
                          className="min-h-[36px] rounded-[10px] shrink-0"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                          {savingId === starter.id ? 'Saving...' : 'Save'}
                        </Button>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{starter.unitLabel}</span>
                        <span className="font-medium text-foreground tabular-nums">
                          {starter.formatValue(val)}
                        </span>
                      </div>
                      <Slider
                        aria-label={starter.title}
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

                    <div className="grid grid-cols-4 gap-2 pt-2 border-t border-border text-center tabular-nums">
                      {(['1m', '3m', '6m', '12m'] as const).map((horizon, i) => {
                        const monthsMult = [1, 3, 6, 12][i];
                        const saved =
                          backendProj?.[horizon]?.saved ?? monthly * monthsMult;
                        return (
                          <div key={horizon} className="space-y-0.5">
                            <p className="text-xs text-muted-foreground">
                              {monthsMult} {monthsMult === 1 ? 'mo' : 'mos'}
                            </p>
                            <p className="text-sm font-semibold text-foreground">
                              {formatINR(Number(saved))}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {hasToken && (savedQuery.data?.length ?? 0) > 0 && (
            <section aria-label="Saved practice scenarios" className="space-y-3">
              <h2 className="text-lg font-semibold font-display text-foreground">
                Saved scenarios
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedQuery.data!.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[12px] border border-border bg-card p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-medium text-foreground truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatINR(item.amount)}/month · Saved {formatDateShort(item.created_at)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => handleDeleteSaved(item.id)}
                      className="min-h-[38px] min-w-[38px] text-destructive hover:text-destructive shrink-0"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Free-form Try a spend */}
          <section aria-label="Try a spend" className="max-w-[680px] space-y-5 pt-2">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold font-display text-foreground">
                Try a spend
              </h2>
              <p className="text-sm text-muted-foreground">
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
              <div className="space-y-5 rounded-[16px] border border-dashed border-border bg-card p-5 sm:p-6">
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
        </div>
      </main>

      <BottomBar />
    </div>
  );
}
