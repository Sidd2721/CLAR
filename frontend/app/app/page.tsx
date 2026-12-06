'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import Link from 'next/link';
import { LogIn, FlaskConical } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Navbar } from '@/components/clar/navbar';
import { IntentForm } from '@/components/clar/intent-form';
import { DecisionCard } from '@/components/clar/decision-card';
import { ReasonModal } from '@/components/clar/reason-modal';
import { PersonaToggle } from '@/components/clar/persona-toggle';
import { ErrorDisplay } from '@/components/clar/error-display';

import { usePersona } from '@/contexts/PersonaContext';
import {
  simulate,
  APIError,
  getTimeCost,
  getToken,
  type Category,
  type SimulateRequest,
  type SimulateResponse,
} from '@/lib/api/client';
import { useBenchmarks } from '@/lib/benchmarks/use-benchmarks';

type ViewState = 'form' | 'result' | 'error' | 'logged-out';

export default function AppPage() {
  const { persona, personaConfig } = usePersona();
  const [viewState, setViewState] = useState<ViewState>('form');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SimulateResponse | null>(null);
  const [error, setError] = useState('');
  const [showReasons, setShowReasons] = useState(false);

  const [lastRequest, setLastRequest] = useState<SimulateRequest | null>(null);
  const pageEnterTimeRef = useRef<number>(Date.now());
  const [pauseSeconds, setPauseSeconds] = useState<number | null>(null);

  const [timeCost, setTimeCost] = useState<{
    hours: number;
    label: string;
  } | null>(null);
  const [timeCostMessage, setTimeCostMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      setViewState('logged-out');
    }
  }, []);

  const {
    data: benchmarks,
    loading: benchmarksLoading,
    error: benchmarksError,
  } = useBenchmarks(
    lastRequest?.amount ?? null,
    lastRequest?.hourly_income
  );

  const handleSubmit = useCallback(async (request: SimulateRequest) => {
    setIsLoading(true);
    setError('');
    setLastRequest(request);

    const now = Date.now();
    const secondsPaused = Math.max(
      1,
      Math.round((now - pageEnterTimeRef.current) / 1000)
    );
    setPauseSeconds(secondsPaused);

    try {
      const response = await simulate(request);

      setTimeCost(null);
      setTimeCostMessage(null);
      try {
        const tc = await getTimeCost(
          request.amount,
          request.hourly_income ?? 0
        );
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
        setTimeCost(null);
        setTimeCostMessage('Time cost unavailable');
      }

      setResult(response);
      setViewState('result');
    } catch (err) {
      if (err instanceof APIError) {
        if (err.status === 401 || err.status === 403) {
          setViewState('logged-out');
          return;
        }
        setError(err.message);
      } else {
        setError('Decision temporarily unavailable. Please try again.');
      }
      setViewState('error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleReset = useCallback(() => {
    setResult(null);
    setTimeCost(null);
    setTimeCostMessage(null);
    setPauseSeconds(null);
    setLastRequest(null);
    setViewState(getToken() ? 'form' : 'logged-out');
    setError('');
    pageEnterTimeRef.current = Date.now();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-xl mx-auto">
          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              {viewState === 'result' ? 'Your Spending Decision' : personaConfig.greeting}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              {viewState === 'result'
                ? 'Deterministic evaluation based on your stated context.'
                : 'Enter the amount, category, and context before you buy.'}
            </p>
          </div>

          {viewState === 'logged-out' && (
            <Card className="border border-border shadow-md">
              <CardHeader>
                <CardTitle>Sign in to Save & Evaluate</CardTitle>
                <CardDescription>
                  You are currently signed out. Log in to run and save spending checks, or try the Sandbox.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col sm:flex-row gap-3">
                <Link href="/login" className="flex-1">
                  <Button className="w-full">
                    <LogIn className="mr-2 h-4 w-4" />
                    Sign In
                  </Button>
                </Link>
                <Link href="/sandbox" className="flex-1">
                  <Button variant="outline" className="w-full">
                    <FlaskConical className="mr-2 h-4 w-4" />
                    Open Sandbox
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {viewState === 'form' && (
            <>
              <PersonaToggle />
              <IntentForm
                persona={persona}
                onSubmit={handleSubmit}
                isLoading={isLoading}
              />
            </>
          )}

          {viewState === 'result' && result && (
            <DecisionCard
              decision={result.decision}
              reasons={result.reasons}
              persona={persona}
              amount={lastRequest?.amount ?? 0}
              category={(lastRequest?.category ?? 'other') as Category}
              monthlyIncome={lastRequest?.monthly_income ?? 0}
              goalActive={lastRequest?.goal_active ?? false}
              pauseSeconds={pauseSeconds}
              timeCost={timeCost}
              timeCostMessage={timeCostMessage}
              benchmarks={benchmarks}
              benchmarksLoading={benchmarksLoading}
              benchmarksError={benchmarksError}
              onShowReasons={() => setShowReasons(true)}
              onReset={handleReset}
            />
          )}

          {viewState === 'error' && (
            <ErrorDisplay message={error} onRetry={handleReset} />
          )}

          {result && (
            <ReasonModal
              open={showReasons}
              onOpenChange={setShowReasons}
              reasons={result.reasons}
            />
          )}
        </div>
      </main>
    </div>
  );
}
