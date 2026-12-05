'use client';

import { useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Brain, LayoutDashboard, LogOut } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { IntentForm } from '@/components/clar/intent-form';
import { DecisionCard } from '@/components/clar/decision-card';
import { ReasonModal } from '@/components/clar/reason-modal';
import { PersonaToggle } from '@/components/clar/persona-toggle';
import { ErrorDisplay } from '@/components/clar/error-display';

import {
  simulate,
  logout,
  APIError,
  getTimeCost,
} from '@/lib/api/client';

import type {
  Persona,
  SimulateRequest,
  SimulateResponse,
} from '@/lib/api/client';

import { getPersonaConfig } from '@/lib/personas';
import { getAlternatives } from '@/lib/aaa/recommendations';
import { useBenchmarks } from '@/lib/benchmarks/use-benchmarks';

type ViewState = 'form' | 'result' | 'error';

export default function AppPage() {
  /* -------------------- Core State -------------------- */
  const [persona, setPersona] = useState<Persona>('aspirant');
  const [viewState, setViewState] = useState<ViewState>('form');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SimulateResponse | null>(null);
  const [error, setError] = useState('');
  const [showReasons, setShowReasons] = useState(false);

  /* -------------------- AAA Context -------------------- */
  const [submittedAmount, setSubmittedAmount] = useState<number | null>(null);

  // Awareness
  const pageEnterTimeRef = useRef<number>(Date.now());
  const [pauseSeconds, setPauseSeconds] = useState<number | null>(null);

  // Alignment
  const [timeCost, setTimeCost] = useState<{
    hours: number;
    label: string;
  } | null>(null);

  /* -------------------- Benchmarks -------------------- */
  const {
    data: benchmarks,
    loading: benchmarksLoading,
    error: benchmarksError,
  } = useBenchmarks(submittedAmount);

  const personaConfig = getPersonaConfig(persona);

  /* -------------------- Handlers -------------------- */

  const handleSubmit = useCallback(
    async (request: SimulateRequest) => {
      setIsLoading(true);
      setError('');

      setSubmittedAmount(request.amount);

      const now = Date.now();
      const secondsPaused = Math.max(
        1,
        Math.round((now - pageEnterTimeRef.current) / 1000)
      );
      setPauseSeconds(secondsPaused);

      try {
        const response = await simulate(request);

        if (request.hourly_income) {
          const tc = await getTimeCost(
            request.amount,
            request.hourly_income
          );
          setTimeCost(tc.time_cost);
        } else {
          setTimeCost(null);
        }

        setResult(response);
        setViewState('result');
      } catch (err) {
        if (err instanceof APIError) {
          setError(err.message);
        } else {
          setError('Decision temporarily unavailable. Please try again.');
        }
        setViewState('error');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const handleReset = useCallback(() => {
    setResult(null);
    setTimeCost(null);
    setPauseSeconds(null);
    setSubmittedAmount(null);
    setViewState('form');
    setError('');
    pageEnterTimeRef.current = Date.now();
  }, []);

  const handleLogout = useCallback(() => {
    logout();
  }, []);

  /* -------------------- Render -------------------- */

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="border-b bg-white sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            <span className="text-xl font-semibold">CLAR</span>
          </Link>

          <nav className="flex items-center gap-2">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </nav>
        </div>
      </header>

      {/* Main */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-lg mx-auto">

          {/* Greeting */}
          <div className="text-center mb-8">
            <h1 className="text-2xl font-semibold mb-2">
              {viewState === 'form'
                ? personaConfig.greeting
                : 'Your Decision'}
            </h1>
            <p className="text-muted-foreground">
              {viewState === 'form'
                ? 'Enter the details of your planned spending below.'
                : 'Based on the information you provided.'}
            </p>
          </div>

          {viewState === 'form' && (
            <>
              <PersonaToggle value={persona} onChange={setPersona} />
              <IntentForm
                persona={persona}
                onSubmit={handleSubmit}
                isLoading={isLoading}
              />
            </>
          )}

          {viewState === 'result' && result && (
            <>
              <DecisionCard
                decision={result.decision}
                reasons={result.reasons}
                persona={persona}
                onShowReasons={() => setShowReasons(true)}
                onReset={handleReset}
              />

              {pauseSeconds !== null && (
                <p style={{ textAlign: 'center', marginTop: 12 }}>
                  ⏸ You paused for {pauseSeconds} seconds before spending
                </p>
              )}

              {timeCost && (
                <div style={{ marginTop: 16 }}>
                  <p>This cost equals {timeCost.label}</p>
                  <progress
                    value={Math.min(timeCost.hours, 8)}
                    max={8}
                    style={{ width: '100%' }}
                  />
                </div>
              )}

              {result.decision === 'REFLECT' && submittedAmount && (
                <div style={{ marginTop: 20 }}>
                  <p>If redirected, this could become:</p>
                  <ul>
                    {getAlternatives(submittedAmount).map((alt, idx) => (
                      <li key={idx}>{alt.icon} {alt.label}</li>
                    ))}
                  </ul>
                </div>
              )}

              {benchmarks && (
                <div style={{ marginTop: 24 }}>
                  <p>This amount compared to common benchmarks:</p>
                  <ul>
                    {benchmarks.fd && <li>🏦 FD: {benchmarks.fd}</li>}
                    {benchmarks.gold && <li>🪙 Gold: {benchmarks.gold}</li>}
                    {benchmarks.festival && <li>🎉 Festival: {benchmarks.festival}</li>}
                    {benchmarks.time && <li>⏳ Time: {benchmarks.time}</li>}
                  </ul>
                </div>
              )}

              {benchmarksLoading && <p>Loading comparisons…</p>}
              {benchmarksError && <p>{benchmarksError}</p>}
            </>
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
