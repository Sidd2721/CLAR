'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LogIn, FlaskConical } from 'lucide-react';
import { toast } from 'sonner';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import {
  IntentForm,
  type IntentFormNumbers,
  type IntentFormSubmitPayload,
} from '@/components/clar/intent-form';
import { DecisionCard } from '@/components/clar/decision-card';
import { PersonaToggle } from '@/components/clar/persona-toggle';
import { Banner } from '@/components/clar/banner';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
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

type ViewState = 'form' | 'result' | 'error';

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
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SimulateResponse | null>(null);
  const [error, setError] = useState('');
  const [lastCategory, setLastCategory] = useState<Category>('food');
  const [lastHourly, setLastHourly] = useState<number>(0);
  const [isEssential, setIsEssential] = useState(false);
  const [selectedOutcome, setSelectedOutcome] = useState<SpendOutcome | null>(null);

  useEffect(() => {
    setMounted(true);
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
      numbers,
      numbersDirty,
    }: IntentFormSubmitPayload) => {
      setIsLoading(true);
      setError('');
      setLastCategory(category);
      setLastHourly(numbers.hourly_earnings);
      setIsEssential(essentialFlag);
      setSelectedOutcome(null);

      const draftSnapshot = {
        amount,
        category,
        isEssential: essentialFlag,
        monthlyIncome: numbers.monthly_income,
        hourlyIncome: numbers.hourly_earnings,
        dailySpendCount: numbers.spends_per_day,
        monthlyMicroSpendTotal: numbers.small_spend_total,
        discretionaryBudget: numbers.discretionary_budget,
        goalActive: numbers.goal_active,
        persona,
      };
      saveCheckDraft(draftSnapshot);

      try {
        const token = getToken();
        const response = token
          ? await runSignedInCheck({
              amount,
              category,
              is_essential: essentialFlag,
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
          : await runGuestCheck({
              amount,
              category,
              is_essential: essentialFlag,
              monthly_income: numbers.monthly_income,
              hourly_earnings: numbers.hourly_earnings,
              discretionary_budget: numbers.discretionary_budget,
              spends_per_day: numbers.spends_per_day,
              small_spend_total: numbers.small_spend_total,
            });

        clearCheckDraft();
        setResult(response);
        setViewState('result');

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
            : 'Could not run this check right now. Try again in a moment.'
        );
        setViewState('error');
      } finally {
        setIsLoading(false);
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

  const handleReset = useCallback(() => {
    setResult(null);
    setSelectedOutcome(null);
    setError('');
    setViewState('form');
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-24 md:pb-12">
        <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
          <header className="space-y-1.5">
            <h1 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
              {viewState === 'result' ? 'Your spending check' : personaConfig.greeting}
            </h1>
            <p className="text-base text-muted-foreground">
              {viewState === 'result'
                ? 'Calculated deterministically from your stated numbers using the same five rules.'
                : 'Enter what you plan to spend to see the time cost, goal impact, and alternatives.'}
            </p>
          </header>

          {!mounted && (
            <div className="space-y-4">
              <Skeleton variant="panel" className="h-44" />
              <Skeleton variant="panel" className="h-32" />
            </div>
          )}

          {mounted && !hasToken && viewState === 'form' && (
            <Banner
              variant="info"
              title="Checking as a guest"
              action={
                <div className="flex items-center gap-2">
                  <Button asChild size="sm" variant="outline" className="min-h-[36px] rounded-[10px] bg-card">
                    <Link href="/login?next=/check">
                      <LogIn className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Sign in
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="ghost" className="min-h-[36px] rounded-[10px]">
                    <Link href="/sandbox">
                      <FlaskConical className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Practice
                    </Link>
                  </Button>
                </div>
              }
            >
              You can run checks immediately without an account. Sign in if you want checks saved to your history.
            </Banner>
          )}

          {mounted && viewState === 'form' && (
            <div className="space-y-6">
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
              />
            </div>
          )}

          {mounted && viewState === 'result' && result && (
            <DecisionCard
              result={result}
              category={lastCategory}
              hourlyIncome={lastHourly}
              isEssential={isEssential}
              goal={goalQuery.data ?? null}
              selectedOutcome={selectedOutcome}
              onSelectOutcome={handleSelectOutcome}
              onReset={handleReset}
            />
          )}

          {mounted && viewState === 'error' && (
            <ErrorState message={error} onRetry={handleReset} />
          )}
        </div>
      </main>

      <BottomBar />
    </div>
  );
}

export default function CheckPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background text-foreground flex flex-col">
          <TopBar />
          <main className="max-w-[680px] w-full mx-auto px-4 sm:px-6 py-10 space-y-4">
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
