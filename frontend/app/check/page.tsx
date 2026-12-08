'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Coins, FlaskConical, LogIn, Scale, Target } from 'lucide-react';
import { toast } from 'sonner';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { PageShell, Reveal } from '@/components/page-shell';
import {
  IntentForm,
  type IntentFormNumbers,
  type IntentFormSubmitPayload,
} from '@/components/clar/intent-form';
import { DecisionCard, loadGuestGoalDraft } from '@/components/clar/decision-card';
import { PersonaToggle } from '@/components/clar/persona-toggle';
import { Banner, type ClarNoticeKind } from '@/components/clar/banner';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { Vessel } from '@/components/clar/vessel';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { usePersona } from '@/contexts/PersonaContext';
import {
  clearCheckDraft,
  fetchActiveGoal,
  fetchUserProfile,
  loadCheckDraft,
  runGuestCheck,
  runSignedInCheck,
  saveCheckDraft,
  saveUserProfile,
  submitOutcomeFeedback,
  useSession,
  type SpendOutcome,
} from '@/contexts/SessionContext';
import {
  APIError,
  getCategories,
  getToken,
  type Category,
  type SimulateResponse,
} from '@/lib/api/client';
import { COPY } from '@/lib/copy';
import { formatINR, VERDICT_META } from '@/lib/format';
import { cn } from '@/lib/utils';

type ViewState = 'form' | 'result' | 'error';

const RECENT_AMOUNTS_KEY = 'clar_recent_amounts';

function recordRecentAmount(amount: number) {
  if (typeof window === 'undefined' || !Number.isFinite(amount) || amount <= 0) return;
  try {
    const raw = localStorage.getItem(RECENT_AMOUNTS_KEY);
    const existing = raw ? (JSON.parse(raw) as number[]) : [];
    const next = [amount, ...existing.filter((n) => n !== amount)].slice(0, 3);
    localStorage.setItem(RECENT_AMOUNTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function CheckPageContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { persona, personaConfig } = usePersona();
  const { isSignedIn, handleSessionExpired } = useSession();

  const amountParam = searchParams.get('amount');
  const parsedParamAmount = amountParam ? Number(amountParam) : null;
  const initialAmount =
    parsedParamAmount && Number.isFinite(parsedParamAmount) && parsedParamAmount > 0
      ? parsedParamAmount
      : null;

  const [viewState, setViewState] = useState<ViewState>('form');
  const [mounted, setMounted] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [slowWaiting, setSlowWaiting] = useState(false);
  const [result, setResult] = useState<SimulateResponse | null>(null);
  const [error, setError] = useState('');
  const [errorKind, setErrorKind] = useState<ClarNoticeKind | null>(null);
  const [lastAmount, setLastAmount] = useState<number>(0);
  const [lastCategory, setLastCategory] = useState<Category>('food');
  const [lastHourly, setLastHourly] = useState<number>(0);
  const [lastNumbers, setLastNumbers] = useState<IntentFormNumbers | null>(null);
  const [isEssential, setIsEssential] = useState(false);
  const [lastPlannedDate, setLastPlannedDate] = useState<string | null>(null);
  const [selectedOutcome, setSelectedOutcome] = useState<SpendOutcome | null>(null);
  const [whatChangesLoading, setWhatChangesLoading] = useState(false);
  const [whatChangesRows, setWhatChangesRows] = useState<
    Array<{ label: string; result: SimulateResponse }> | null
  >(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const submittingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setMounted(true);
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const onOffline = () => setIsOnline(false);
    const onOnline = () => {
      setIsOnline(true);
      toast.success(COPY.errors.backOnline);
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      abortRef.current?.abort();
    };
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });

  const profileQuery = useQuery({
    queryKey: ['user-profile'],
    queryFn: fetchUserProfile,
    enabled: hasToken,
    staleTime: 30_000,
  });

  const goalQuery = useQuery({
    queryKey: ['active-goal'],
    queryFn: fetchActiveGoal,
    enabled: hasToken,
    staleTime: 30_000,
  });

  useEffect(() => {
    const err = profileQuery.error || goalQuery.error;
    if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
      handleSessionExpired(loadCheckDraft() ?? undefined);
    }
  }, [profileQuery.error, goalQuery.error, handleSessionExpired]);

  const handleSaveProfile = useCallback(
    async (numbers: IntentFormNumbers) => {
      if (!getToken()) {
        toast.info('Your numbers are saved in this browser for guest checks.');
        return;
      }
      try {
        const updated = await saveUserProfile({
          monthly_income: numbers.monthly_income,
          hourly_earnings: numbers.hourly_earnings,
          spends_per_day: numbers.spends_per_day,
          small_spend_total: numbers.small_spend_total,
          discretionary_budget: numbers.discretionary_budget,
        });
        queryClient.setQueryData(['user-profile'], updated);
        toast.success('Your numbers are saved.');
      } catch (err) {
        if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
          handleSessionExpired(loadCheckDraft() ?? undefined);
          return;
        }
        toast.error('Could not save your numbers. Try again.');
      }
    },
    [handleSessionExpired, queryClient]
  );

  const handleSubmit = useCallback(
    async ({
      amount,
      category,
      isEssential: essentialFlag,
      plannedDate,
      numbers,
      numbersDirty,
    }: IntentFormSubmitPayload) => {
      if (submittingRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
        toast.error(COPY.errors.offline);
        return;
      }

      submittingRef.current = true;
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      setIsLoading(true);
      setSlowWaiting(false);
      setError('');
      setErrorKind(null);
      setWhatChangesRows(null);
      setLastAmount(amount);
      setLastCategory(category);
      setLastHourly(numbers.hourly_earnings);
      setLastNumbers(numbers);
      setIsEssential(essentialFlag);
      setLastPlannedDate(plannedDate ?? null);
      setSelectedOutcome(null);

      const slowTimer = window.setTimeout(() => setSlowWaiting(true), 4000);

      const draftSnapshot = {
        amount,
        category,
        isEssential: essentialFlag,
        plannedDate: plannedDate ?? null,
        monthlyIncome: numbers.monthly_income,
        hourlyIncome: numbers.hourly_earnings,
        dailySpendCount: numbers.spends_per_day,
        monthlyMicroSpendTotal: numbers.small_spend_total,
        discretionaryBudget: numbers.discretionary_budget,
        goalActive: numbers.goal_active,
        persona,
      };
      saveCheckDraft(draftSnapshot);
      recordRecentAmount(amount);

      try {
        const token = getToken();
        const response = token
          ? await runSignedInCheck({
              amount,
              category,
              is_essential: essentialFlag,
              planned_date: plannedDate ?? null,
              numbersPatch: numbersDirty
                ? {
                    monthly_income: numbers.monthly_income,
                    hourly_earnings: numbers.hourly_earnings,
                    spends_per_day: numbers.spends_per_day,
                    small_spend_total: numbers.small_spend_total,
                    discretionary_budget: numbers.discretionary_budget,
                  }
                : undefined,
            })
          : await (() => {
              const guestGoal = loadGuestGoalDraft();
              return runGuestCheck({
                amount,
                category,
                is_essential: essentialFlag,
                planned_date: plannedDate ?? null,
                monthly_income: numbers.monthly_income,
                hourly_earnings: numbers.hourly_earnings,
                discretionary_budget: numbers.discretionary_budget,
                spends_per_day: numbers.spends_per_day,
                small_spend_total: numbers.small_spend_total,
                goal_title: guestGoal?.title ?? null,
                goal_target: guestGoal?.target_amount ?? null,
                goal_saved: guestGoal?.saved_amount ?? null,
                goal_monthly: guestGoal?.monthly_contribution ?? null,
              });
            })();

        clearCheckDraft();
        setResult(response);
        setViewState('result');
        setLiveAnnouncement(
          `${VERDICT_META[response.verdict].label} for ${formatINR(amount)}. ${response.sentence}`
        );

        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }

        if (token) {
          queryClient.invalidateQueries({ queryKey: ['user-profile'] });
          queryClient.invalidateQueries({ queryKey: ['decisions'] });
          queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
          queryClient.invalidateQueries({ queryKey: ['monthly-insights'] });
        }
      } catch (err) {
        if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
          handleSessionExpired(draftSnapshot);
          return;
        }
        if (err instanceof APIError && err.kind === 'rate_limit') {
          setErrorKind('rate_limit');
          setError(err.message);
        } else if (err instanceof APIError && err.status === 422) {
          setErrorKind('validation');
          setError(err.message);
        } else if (err instanceof APIError && err.status >= 500) {
          setErrorKind('server');
          setError(err.message);
        } else {
          setErrorKind(null);
          setError(err instanceof Error ? err.message : COPY.errors.unreachable);
        }
        setViewState('error');
      } finally {
        window.clearTimeout(slowTimer);
        setSlowWaiting(false);
        setIsLoading(false);
        submittingRef.current = false;
      }
    },
    [handleSessionExpired, persona, queryClient]
  );

  const handleSelectOutcome = useCallback(
    async (outcome: SpendOutcome): Promise<boolean> => {
      if (!result?.decision_id) return false;
      setSelectedOutcome(outcome);
      try {
        const res = await submitOutcomeFeedback(result.decision_id, outcome);
        if (!res.savedToServer) return false;
        queryClient.invalidateQueries({ queryKey: ['decisions'] });
        queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
        queryClient.invalidateQueries({ queryKey: ['monthly-insights'] });
        return true;
      } catch (err) {
        if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
          handleSessionExpired();
          return false;
        }
        throw err;
      }
    },
    [handleSessionExpired, queryClient, result?.decision_id]
  );

  const handleExploreChanges = async () => {
    if (!lastAmount || !lastNumbers) return;
    setWhatChangesLoading(true);
    try {
      const base = {
        category: lastCategory,
        is_essential: isEssential,
        monthly_income: lastNumbers.monthly_income,
        hourly_earnings: lastNumbers.hourly_earnings,
        discretionary_budget: lastNumbers.discretionary_budget,
        spends_per_day: lastNumbers.spends_per_day,
        small_spend_total: lastNumbers.small_spend_total,
      };
      const [less25, less50, noGoal] = await Promise.all([
        runGuestCheck({ ...base, amount: Math.max(1, Math.round(lastAmount * 0.75)) }),
        runGuestCheck({ ...base, amount: Math.max(1, Math.round(lastAmount * 0.5)) }),
        runGuestCheck({ ...base, amount: lastAmount }),
      ]);
      setWhatChangesRows([
        { label: `25% lower (${formatINR(Math.max(1, Math.round(lastAmount * 0.75)))})`, result: less25 },
        { label: `50% lower (${formatINR(Math.max(1, Math.round(lastAmount * 0.5)))})`, result: less50 },
        { label: `Without active goal (${formatINR(lastAmount)})`, result: noGoal },
      ]);
    } catch {
      toast.error('Could not load comparison checks right now.');
    } finally {
      setWhatChangesLoading(false);
    }
  };

  const handleReset = useCallback(() => {
    setResult(null);
    setSelectedOutcome(null);
    setWhatChangesRows(null);
    setError('');
    setErrorKind(null);
    setLiveAnnouncement('');
    setViewState('form');
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        const input = document.getElementById('amount') as HTMLInputElement | null;
        input?.focus();
      }, 40);
    }
  }, []);

  const showResult = mounted && viewState === 'result' && Boolean(result);

  return (
    <PageShell
      width="max-w-[1200px]"
      title={showResult ? 'Your spending check' : personaConfig.greeting}
      subtitle={
        showResult
          ? 'Calculated deterministically from your stated numbers using the same five rules.'
          : 'Enter what you plan to spend to see the time cost, goal impact, and alternatives.'
      }
    >
      {/* Polite single announcement per completed check */}
      <div role="status" aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      {!isOnline && (
        <Reveal>
          <Banner kind="offline" />
        </Reveal>
      )}

      {!mounted && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <Skeleton variant="panel" className="h-56" />
            <Skeleton variant="panel" className="h-36" />
          </div>
          <div className="hidden lg:block lg:col-span-7">
            <Skeleton variant="panel" className="h-96" />
          </div>
        </div>
      )}

      {mounted && !hasToken && !showResult && (
        <Reveal>
          <Banner
            variant="info"
            title="Checking as a guest"
            action={
              <div className="flex flex-wrap items-center gap-3">
                <Button asChild size="sm" className="min-h-[38px] rounded-[12px] px-4">
                  <Link href="/login?next=/check">
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign in to save checks
                  </Link>
                </Button>
                <Link
                  href="/sandbox"
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-1 text-sm font-medium text-[var(--brand-text)] hover:underline underline-offset-4"
                >
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  Practice
                </Link>
              </div>
            }
          >
            You can run checks immediately without an account. Sign in to save checks to your history.
          </Banner>
        </Reveal>
      )}

      {mounted && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left column: Input panel (always visible on >=1024px; hidden on mobile while viewing result) */}
          <div
            className={cn(
              'lg:col-span-5 space-y-5',
              showResult && 'hidden lg:block'
            )}
          >
            {viewState === 'error' && error && (
              errorKind === 'rate_limit' ? (
                <Banner kind="rate_limit" title="Check limit reached">
                  {error}
                </Banner>
              ) : (
                <ErrorState message={error} onRetry={handleReset} />
              )
            )}

            <PersonaToggle />

            <IntentForm
              persona={persona}
              categories={categoriesQuery.data}
              initialAmount={initialAmount}
              profile={profileQuery.data ?? null}
              onSaveProfile={hasToken ? handleSaveProfile : undefined}
              onSubmit={handleSubmit}
              isLoading={isLoading}
              submitLabel="Check this spend"
              stickyMobileSubmit={false}
            />

            {slowWaiting && (
              <p role="status" className="text-xs text-ink-2 text-center">
                {COPY.errors.coldStart}
              </p>
            )}
          </div>

          {/* Right column: Result region (side-by-side >=1024px; stacked/active on mobile) */}
          <div
            className={cn(
              'lg:col-span-7',
              !showResult && 'hidden lg:block'
            )}
          >
            {showResult && result ? (
              <div className="space-y-5">
                <DecisionCard
                  result={result}
                  category={lastCategory}
                  hourlyIncome={lastHourly}
                  monthlyIncome={lastNumbers?.monthly_income ?? profileQuery.data?.monthly_income ?? 0}
                  discretionaryBudget={
                    lastNumbers?.discretionary_budget ?? profileQuery.data?.discretionary_budget ?? 0
                  }
                  isEssential={isEssential}
                  plannedDate={lastPlannedDate}
                  goal={goalQuery.data ?? null}
                  selectedOutcome={selectedOutcome}
                  onSelectOutcome={handleSelectOutcome}
                  onReset={handleReset}
                  autoFocusHeading={false}
                />

                <Card tier="raised" className="rounded-[20px] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold font-display text-ink">
                        See what would change this
                      </h3>
                      <p className="text-xs text-ink-2">
                        Runs in preview only without adding extra log entries.
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={whatChangesLoading}
                      onClick={handleExploreChanges}
                      className="min-h-[38px] rounded-[12px]"
                    >
                      <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      {whatChangesLoading ? 'Checking...' : 'Compare options'}
                    </Button>
                  </div>

                  {whatChangesRows && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      {whatChangesRows.map((row) => (
                        <div
                          key={row.label}
                          className="rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)]/70 p-3 space-y-1.5"
                        >
                          <p className="text-xs font-medium text-ink-2">{row.label}</p>
                          <VerdictBadge verdict={row.result.verdict} size="sm" />
                          <p className="text-xs text-ink-3 leading-snug">{row.result.sentence}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            ) : (
              <Card tier="glass" glassTier="a" className="rounded-[28px] p-7 space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1.5 max-w-md">
                    <h2 className="font-display text-xl font-semibold text-ink">
                      Your AAA result appears here
                    </h2>
                    <p className="text-sm text-ink-2 leading-relaxed">
                      Enter an amount and category on the left to pour a live verdict and inspect work-hour cost, goal timeline shift, and reference benchmarks.
                    </p>
                  </div>
                  <Vessel
                    level={0}
                    hue="brand"
                    label="Ready for check"
                    valueText="Ready"
                    size="sm"
                    showLabel={false}
                    animate={false}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-[var(--hairline)]">
                  <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--panel)]/70 p-4 space-y-1.5">
                    <Clock className="h-4 w-4 text-[var(--brand-text)]" aria-hidden="true" />
                    <p className="text-sm font-semibold font-display text-ink">Awareness</p>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Work hours and income share translated into day slabs.
                    </p>
                  </div>
                  <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--panel)]/70 p-4 space-y-1.5">
                    <Target className="h-4 w-4 text-[var(--brand-text)]" aria-hidden="true" />
                    <p className="text-sm font-semibold font-display text-ink">Alignment</p>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Flexible budget share and active savings goal delay.
                    </p>
                  </div>
                  <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--panel)]/70 p-4 space-y-1.5">
                    <Coins className="h-4 w-4 text-[var(--brand-text)]" aria-hidden="true" />
                    <p className="text-sm font-semibold font-display text-ink">Alternatives</p>
                    <p className="text-xs text-ink-2 leading-relaxed">
                      Gold and FD illustrations with zero verdict weight.
                    </p>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </PageShell>
  );
}

export default function CheckPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col">
          <TopBar />
          <div className="flex-1 lg:pl-[68px]">
            <main
              id="main"
              className="relative z-10 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-28 md:pb-16 grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              <div className="lg:col-span-5 space-y-4">
                <Skeleton variant="panel" className="h-56" />
                <Skeleton variant="panel" className="h-36" />
              </div>
              <div className="hidden lg:block lg:col-span-7">
                <Skeleton variant="panel" className="h-96" />
              </div>
            </main>
          </div>
          <BottomBar />
        </div>
      }
    >
      <CheckPageContent />
    </Suspense>
  );
}
