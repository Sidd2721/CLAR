'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LogIn, FlaskConical } from 'lucide-react';
import { toast } from 'sonner';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { IntentForm, type IntentFormSubmitPayload } from '@/components/clar/intent-form';
import { DecisionCard } from '@/components/clar/decision-card';
import { PersonaToggle } from '@/components/clar/persona-toggle';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';

import { usePersona } from '@/contexts/PersonaContext';
import {
  clearCheckDraft,
  fetchActiveGoal,
  fetchAlternatives,
  fetchUserProfile,
  loadCheckDraft,
  saveCheckDraft,
  saveUserProfile,
  submitOutcomeFeedback,
  useSession,
  type SpendOutcome,
  type UserNumbersProfile,
} from '@/contexts/SessionContext';
import {
  APIError,
  getCategories,
  getTimeCost,
  getToken,
  simulate,
  type Category,
  type SimulateRequest,
  type SimulateResponse,
} from '@/lib/api/client';

type ViewState = 'form' | 'result' | 'error' | 'logged-out';

function CheckPageContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { persona, personaConfig } = usePersona();
  const { handleSessionExpired } = useSession();

  const amountParam = searchParams.get('amount');
  const parsedParamAmount = amountParam ? Number(amountParam) : null;
  const initialAmount =
    parsedParamAmount && Number.isFinite(parsedParamAmount) && parsedParamAmount > 0
      ? parsedParamAmount
      : null;

  const [viewState, setViewState] = useState<ViewState>('form');
  const [mounted, setMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<(SimulateResponse & { id?: string }) | null>(null);
  const [error, setError] = useState('');
  const [lastRequest, setLastRequest] = useState<SimulateRequest | null>(null);
  const [isEssential, setIsEssential] = useState(false);
  const [selectedOutcome, setSelectedOutcome] = useState<SpendOutcome | null>(null);

  const [timeCost, setTimeCost] = useState<{ hours: number; label: string } | null>(null);
  const [timeCostMessage, setTimeCostMessage] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    if (!getToken()) {
      setViewState('logged-out');
    }
  }, []);

  const hasToken = mounted && Boolean(getToken());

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

  const alternativesQuery = useQuery({
    queryKey: ['alternatives', lastRequest?.amount ?? 0],
    queryFn: () => fetchAlternatives(lastRequest!.amount),
    enabled: Boolean(lastRequest?.amount && lastRequest.amount > 0),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    const err = profileQuery.error || goalQuery.error;
    if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
      handleSessionExpired(loadCheckDraft() ?? undefined);
      setViewState('logged-out');
    }
  }, [profileQuery.error, goalQuery.error, handleSessionExpired]);

  const handleSaveProfile = useCallback(
    async (profile: UserNumbersProfile) => {
      try {
        const res = await saveUserProfile(profile);
        queryClient.setQueryData(['user-profile'], res.profile);
        toast.success('Your numbers are saved for this check.');
      } catch (err) {
        if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
          handleSessionExpired(loadCheckDraft() ?? undefined);
          setViewState('logged-out');
          return;
        }
        toast.error('Could not save your numbers. Try again.');
      }
    },
    [handleSessionExpired, queryClient]
  );

  const handleSubmit = useCallback(
    async ({ request, isEssential: essentialFlag }: IntentFormSubmitPayload) => {
      setIsLoading(true);
      setError('');
      setLastRequest(request);
      setIsEssential(essentialFlag);
      setSelectedOutcome(null);

      // Save draft right before submit in case token just expired
      saveCheckDraft({
        amount: request.amount,
        category: request.category,
        isEssential: essentialFlag,
        dailySpendCount: request.daily_spend_count,
        monthlyMicroSpendTotal: request.monthly_micro_spend_total,
        monthlyIncome: request.monthly_income,
        hourlyIncome: request.hourly_income,
        goalActive: request.goal_active,
        persona: request.persona,
      });

      try {
        const response = (await simulate(request)) as SimulateResponse & { id?: string };

        setTimeCost(null);
        setTimeCostMessage(null);
        try {
          const tc = await getTimeCost(request.amount, request.hourly_income ?? 0);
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
        } catch {
          setTimeCostMessage('Time cost unavailable');
        }

        clearCheckDraft();
        setResult(response);
        setViewState('result');
        queryClient.invalidateQueries({ queryKey: ['decisions'] });
        queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
      } catch (err) {
        if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
          handleSessionExpired(loadCheckDraft() ?? undefined);
          setViewState('logged-out');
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
    [handleSessionExpired, queryClient]
  );

  const handleSelectOutcome = useCallback(
    async (outcome: SpendOutcome) => {
      setSelectedOutcome(outcome);
      try {
        await submitOutcomeFeedback(result?.id, outcome);
        queryClient.invalidateQueries({ queryKey: ['decisions'] });
        queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
      } catch (err) {
        if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
          handleSessionExpired();
          setViewState('logged-out');
        } else {
          throw err;
        }
      }
    },
    [handleSessionExpired, queryClient, result?.id]
  );

  const handleReset = useCallback(() => {
    setResult(null);
    setTimeCost(null);
    setTimeCostMessage(null);
    setLastRequest(null);
    setSelectedOutcome(null);
    setError('');
    setViewState(getToken() ? 'form' : 'logged-out');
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
                ? 'Calculated from your stated numbers using the same five rules every time.'
                : 'Enter what you plan to spend and see the time cost, goal impact, and reasons.'}
            </p>
          </header>

          {!mounted && (
            <div className="space-y-4">
              <Skeleton variant="panel" className="h-44" />
              <Skeleton variant="panel" className="h-32" />
            </div>
          )}

          {mounted && viewState === 'logged-out' && (
            <div className="rounded-[16px] border border-border bg-card p-6 space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-xl font-semibold font-display text-foreground">
                  Sign in to check and keep your history
                </h2>
                <p className="text-sm text-muted-foreground">
                  Signed-in checks save to your private history. You can also try Practice mode
                  without signing in.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button asChild size="lg" className="flex-1 min-h-[44px] rounded-[10px]">
                  <Link href="/login?next=/check">
                    <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                    Sign in
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="flex-1 min-h-[44px] rounded-[10px] bg-card"
                >
                  <Link href="/sandbox">
                    <FlaskConical className="mr-2 h-4 w-4" aria-hidden="true" />
                    Open practice mode
                  </Link>
                </Button>
              </div>
            </div>
          )}

          {mounted && viewState === 'form' && (
            <div className="space-y-6">
              <PersonaToggle />
              <IntentForm
                persona={persona}
                categories={categoriesQuery.data}
                initialAmount={initialAmount}
                profile={profileQuery.data ?? null}
                onSaveProfile={handleSaveProfile}
                onSubmit={handleSubmit}
                isLoading={isLoading}
                submitLabel="Check this spend"
              />
            </div>
          )}

          {mounted && viewState === 'result' && result && lastRequest && (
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
              goal={goalQuery.data ?? null}
              timeCost={timeCost}
              timeCostMessage={timeCostMessage}
              alternatives={alternativesQuery.data ?? null}
              alternativesLoading={alternativesQuery.isLoading}
              alternativesError={
                alternativesQuery.error instanceof Error
                  ? alternativesQuery.error.message
                  : null
              }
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
