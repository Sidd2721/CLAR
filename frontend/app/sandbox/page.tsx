'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { FlaskConical } from 'lucide-react';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { Banner } from '@/components/clar/banner';
import { IntentForm, type IntentFormSubmitPayload } from '@/components/clar/intent-form';
import { DecisionCard } from '@/components/clar/decision-card';
import { PersonaToggle } from '@/components/clar/persona-toggle';
import { TimeRibbon } from '@/components/clar/time-ribbon';
import { ErrorState } from '@/components/clar/error-state';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';

import { usePersona } from '@/contexts/PersonaContext';
import {
  fetchAlternatives,
  simulatePracticeSpend,
  useSession,
} from '@/contexts/SessionContext';
import {
  APIError,
  getCategories,
  getTimeCost,
  type Category,
  type SimulateRequest,
  type SimulateResponse,
} from '@/lib/api/client';
import { formatINR } from '@/lib/format';

interface ScenarioStarter {
  id: string;
  title: string;
  description: string;
  unitLabel: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  monthlyImpact: (val: number) => number;
  formatValue: (val: number) => string;
}

const SCENARIO_STARTERS: ScenarioStarter[] = [
  {
    id: 'food-delivery',
    title: 'Order food less often',
    description: 'Skip a few delivery orders each week and cook or pack instead.',
    unitLabel: 'Skipped orders / week',
    min: 1,
    max: 7,
    step: 1,
    defaultValue: 2,
    monthlyImpact: (val) => val * 350 * 4,
    formatValue: (val) => `${val} ${val === 1 ? 'order' : 'orders'}/week (~Rs 350 each)`,
  },
  {
    id: 'subscription',
    title: 'Cancel a subscription',
    description: 'Pause an unused streaming, fitness, or app plan.',
    unitLabel: 'Monthly plan cost',
    min: 199,
    max: 2500,
    step: 100,
    defaultValue: 499,
    monthlyImpact: (val) => val,
    formatValue: (val) => `${formatINR(val)} / month`,
  },
  {
    id: 'wait-before-buying',
    title: 'Wait before buying',
    description: 'Sleep on impulse buys for 48 hours so fewer items reach checkout.',
    unitLabel: 'Impulse buys skipped / month',
    min: 1,
    max: 10,
    step: 1,
    defaultValue: 2,
    monthlyImpact: (val) => val * 1500,
    formatValue: (val) => `${val} ${val === 1 ? 'item' : 'items'}/month (~Rs 1,500 each)`,
  },
  {
    id: 'save-more',
    title: 'Save more each month',
    description: 'Move a fixed amount into your goal on payday before spending.',
    unitLabel: 'Extra saved / month',
    min: 500,
    max: 20000,
    step: 500,
    defaultValue: 2500,
    monthlyImpact: (val) => val,
    formatValue: (val) => `${formatINR(val)} / month`,
  },
];

export default function PracticePage() {
  const { persona } = usePersona();
  const { handleSessionExpired } = useSession();

  const [scenarioValues, setScenarioValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(SCENARIO_STARTERS.map((s) => [s.id, s.defaultValue]))
  );

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRequest, setLastRequest] = useState<SimulateRequest | null>(null);
  const [isEssential, setIsEssential] = useState(false);
  const [result, setResult] = useState<
    (SimulateResponse & { remaining_balance?: number }) | null
  >(null);
  const [guestUnavailable, setGuestUnavailable] = useState(false);
  const [timeCost, setTimeCost] = useState<{ hours: number; label: string } | null>(null);
  const [timeCostMessage, setTimeCostMessage] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });

  const alternativesQuery = useQuery({
    queryKey: ['alternatives', lastRequest?.amount ?? 0],
    queryFn: () => fetchAlternatives(lastRequest!.amount),
    enabled: Boolean(lastRequest?.amount && lastRequest.amount > 0),
    staleTime: 5 * 60_000,
  });

  const handleTrySpend = async ({ request, isEssential: essential }: IntentFormSubmitPayload) => {
    setIsLoading(true);
    setError(null);
    setGuestUnavailable(false);
    setLastRequest(request);
    setIsEssential(essential);
    setTimeCost(null);
    setTimeCostMessage(null);

    try {
      // Always use the backend time-cost endpoint (single code path with /check)
      const [tcResult, simResult] = await Promise.allSettled([
        getTimeCost(request.amount, request.hourly_income ?? 0),
        simulatePracticeSpend(request),
      ]);

      if (tcResult.status === 'fulfilled') {
        const tc = tcResult.value;
        if (tc.time_cost) {
          setTimeCost({
            hours: Number(tc.time_cost.hours),
            label: tc.time_cost.label,
          });
        } else if (tc.hours !== null && tc.label) {
          setTimeCost({ hours: Number(tc.hours), label: tc.label });
        } else {
          setTimeCostMessage(tc.message ?? 'Time cost unavailable');
        }
      } else {
        setTimeCostMessage('Time cost unavailable right now.');
      }

      if (simResult.status === 'fulfilled') {
        if (simResult.value.guestUnavailable) {
          setGuestUnavailable(true);
          setResult(null);
        } else {
          setResult(simResult.value.response);
        }
      } else {
        const err = simResult.reason;
        if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
          handleSessionExpired();
          setGuestUnavailable(true);
        } else {
          setError(err instanceof Error ? err.message : 'Practice check failed.');
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const resetTry = () => {
    setResult(null);
    setGuestUnavailable(false);
    setError(null);
    setTimeCost(null);
    setTimeCostMessage(null);
  };

  return (
    <div className="min-h-screen bg-[#EEF2F7] dark:bg-[#0D1724] text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-24 md:pb-12">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          <Banner variant="practice">
            Practice mode. Nothing here is saved to your history.
          </Banner>

          <header className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <FlaskConical className="h-6 w-6 text-[var(--clarity)] shrink-0" aria-hidden="true" />
              <h1 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
                Practice
              </h1>
            </div>
            <p className="text-base text-muted-foreground max-w-2xl">
              Explore small habit changes or try a spend freely without affecting your real check
              history.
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
                const monthly = starter.monthlyImpact(val);
                return (
                  <div
                    key={starter.id}
                    className="rounded-[16px] border border-dashed border-border bg-card p-5 space-y-4"
                  >
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold font-display text-foreground">
                        {starter.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">{starter.description}</p>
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
                      {[1, 3, 6, 12].map((months) => (
                        <div key={months} className="space-y-0.5">
                          <p className="text-xs text-muted-foreground">
                            {months} {months === 1 ? 'mo' : 'mos'}
                          </p>
                          <p className="text-sm font-semibold text-foreground">
                            {formatINR(monthly * months)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Free-form Try a spend */}
          <section aria-label="Try a spend" className="max-w-[680px] space-y-5 pt-2">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold font-display text-foreground">
                Try a spend
              </h2>
              <p className="text-sm text-muted-foreground">
                Uses the same backend calculation as Check a spend without saving to your history.
              </p>
            </div>

            {error ? (
              <ErrorState message={error} onRetry={resetTry} />
            ) : result && lastRequest ? (
              <DecisionCard
                decision={result.decision}
                reasons={result.reasons}
                persona={persona}
                amount={lastRequest.amount}
                category={lastRequest.category as Category}
                monthlyIncome={lastRequest.monthly_income}
                hourlyIncome={lastRequest.hourly_income}
                goalActive={lastRequest.goal_active}
                isEssential={isEssential}
                timeCost={timeCost}
                timeCostMessage={timeCostMessage}
                alternatives={alternativesQuery.data ?? null}
                alternativesLoading={alternativesQuery.isLoading}
                alternativesError={
                  alternativesQuery.error instanceof Error
                    ? alternativesQuery.error.message
                    : null
                }
                onReset={resetTry}
                hideOutcomePicker
              />
            ) : guestUnavailable && lastRequest ? (
              <div className="rounded-[16px] border border-dashed border-border bg-card p-6 space-y-5">
                <div className="space-y-1.5">
                  <h3 className="text-lg font-semibold font-display text-foreground">
                    Work-time cost for {formatINR(lastRequest.amount)}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Calculated by the backend time-cost endpoint. Sign in to run the full
                    five-rule verdict in Practice mode.
                  </p>
                </div>

                {timeCost ? (
                  <TimeRibbon
                    hours={timeCost.hours}
                    hourlyRate={lastRequest.hourly_income}
                    amount={lastRequest.amount}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {timeCostMessage || 'Time cost unavailable.'}
                  </p>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  <Button asChild className="min-h-[44px] rounded-[10px]">
                    <Link href="/login?next=/sandbox">Sign in for full verdict</Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetTry}
                    className="min-h-[44px] rounded-[10px] bg-card"
                  >
                    Try another amount
                  </Button>
                </div>
              </div>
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
