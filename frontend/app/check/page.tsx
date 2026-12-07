'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LogIn, FlaskConical, WifiOff, Scale } from 'lucide-react';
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
import { Banner } from '@/components/clar/banner';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { VerdictBadge } from '@/components/clar/verdict-badge';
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
import { formatINR } from '@/lib/format';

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
        if (typeof window !== 'undefined') {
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
        setError(
          err instanceof Error
            ? err.message
            : COPY.errors.unreachable
        );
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
    setViewState('form');
  }, []);

  return (
    <PageShell
      width="max-w-[680px]"
      title={viewState === 'result' ? 'Your spending check' : personaConfig.greeting}
      subtitle={
        viewState === 'result'
          ? 'Calculated deterministically from your stated numbers using the same five rules.'
          : 'Enter what you plan to spend to see the time cost, goal impact, and alternatives.'
      }
    >
        {!isOnline && (
          <Reveal>
            <Banner variant="warning" title="Offline">
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                {COPY.errors.offline}
              </span>
            </Banner>
          </Reveal>
        )}

        {!mounted && (
          <div className="space-y-4">
            <Skeleton variant="panel" className="h-44" />
            <Skeleton variant="panel" className="h-32" />
          </div>
        )}

        {mounted && !hasToken && viewState === 'form' && (
          <Reveal>
            <Banner
              variant="info"
              title="Checking as a guest"
              action={
                <div className="flex flex-wrap items-center gap-3">
                  <Button asChild size="sm" className="btn-primary min-h-[38px] rounded-xl px-4">
                    <Link href="/login?next=/check">
                      <LogIn className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Sign in to save checks
                    </Link>
                  </Button>
                  <Link
                    href="/sandbox"
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-1 text-sm font-medium text-brand-text hover:underline underline-offset-4"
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

        {mounted && (viewState === 'form' || viewState === 'error') && (
          <Reveal className="space-y-6">
            {viewState === 'error' && error && (
              <ErrorState message={error} onRetry={handleReset} />
            )}
            <PersonaToggle />
            <div className="raised rounded-[24px] p-5 sm:p-6">
              <IntentForm
                persona={persona}
                categories={categoriesQuery.data}
                initialAmount={initialAmount}
                profile={profileQuery.data ?? null}
                onSaveProfile={hasToken ? handleSaveProfile : undefined}
                onSubmit={handleSubmit}
                isLoading={isLoading}
                submitLabel="Check this spend"
              />
            </div>
            {slowWaiting && (
              <p role="status" className="text-xs text-ink-2 text-center">
                {COPY.errors.coldStart}
              </p>
            )}
          </Reveal>
        )}

        {mounted && viewState === 'result' && result && (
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
            />

            <div className="raised rounded-[20px] p-5 space-y-3">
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
                  className="min-h-[36px] rounded-xl"
                >
                  <Scale className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  {whatChangesLoading ? 'Checking...' : 'Compare options'}
                </Button>
              </div>

              {whatChangesRows && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {whatChangesRows.map((row) => (
                    <div key={row.label} className="rounded-xl border border-line bg-canvas-2 p-3 space-y-1.5">
                      <p className="text-xs font-medium text-ink-2">{row.label}</p>
                      <VerdictBadge verdict={row.result.verdict} size="sm" />
                      <p className="text-xs text-ink-3 leading-snug">{row.result.sentence}</p>
                    </div>
                  ))}
                </div>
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
          <main id="main" className="relative z-10 max-w-[680px] w-full mx-auto px-5 md:px-8 pt-10 pb-28 md:pb-16 space-y-4">
            <Skeleton variant="panel" className="h-44" />
            <Skeleton variant="panel" className="h-32" />
          </main>
          <BottomBar />
        </div>
      }
    >
      <CheckPageContent />
    </Suspense>
  );
}
