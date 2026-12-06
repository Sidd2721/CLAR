'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { FlaskConical, LogIn } from 'lucide-react';

import { Navbar } from '@/components/clar/navbar';
import { PersonaToggle } from '@/components/clar/persona-toggle';
import { IntentForm } from '@/components/clar/intent-form';
import { DecisionCard } from '@/components/clar/decision-card';
import { ReasonModal } from '@/components/clar/reason-modal';
import { ErrorDisplay } from '@/components/clar/error-display';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import { usePersona } from '@/contexts/PersonaContext';
import {
  APIError,
  getSandboxLedger,
  getToken,
  sandboxSimulate,
  type Category,
  type Decision,
  type SimulateRequest,
  type SimulateResponse,
} from '@/lib/api/client';

interface SandboxLedgerItem {
  amount: number;
  decision: Decision;
  timestamp?: string;
  created_at?: string;
}

export default function SandboxPage() {
  const { persona } = usePersona();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<
    (SimulateResponse & { remaining_balance?: number }) | null
  >(null);
  const [lastRequest, setLastRequest] = useState<SimulateRequest | null>(null);
  const [ledger, setLedger] = useState<SandboxLedgerItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);
  const [showReasons, setShowReasons] = useState(false);

  const loadLedger = useCallback(async () => {
    if (!getToken()) {
      setLoggedOut(true);
      return;
    }
    try {
      const items = (await getSandboxLedger()) as unknown as SandboxLedgerItem[];
      setLedger(Array.isArray(items) ? items : []);
    } catch {
      // ignore initial ledger errors
    }
  }, []);

  useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  const handleSubmit = async (request: SimulateRequest) => {
    setIsLoading(true);
    setError(null);
    setLastRequest(request);
    try {
      const res = (await sandboxSimulate(request)) as SimulateResponse & {
        remaining_balance?: number;
      };
      setResult(res);
      await loadLedger();
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        setLoggedOut(true);
      } else {
        setError(err instanceof Error ? err.message : 'Sandbox simulation failed.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
                <FlaskConical className="h-6 w-6 text-accent" aria-hidden="true" />
                Sandbox Mode
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Test hypothetical spending scenarios without affecting your saved Decision Log.
              </p>
            </div>
            {result?.remaining_balance !== undefined && (
              <Badge variant="secondary" className="font-mono text-xs">
                Sandbox Balance: ₹{result.remaining_balance.toLocaleString('en-IN')}
              </Badge>
            )}
          </div>

          {loggedOut ? (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Sign in to use Sandbox</CardTitle>
                <CardDescription>
                  Sandbox keeps an isolated virtual ledger per user session.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/login">
                  <Button>
                    <LogIn className="mr-2 h-4 w-4" />
                    Sign In
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : error ? (
            <ErrorDisplay message={error} onRetry={() => setError(null)} />
          ) : result ? (
            <DecisionCard
              decision={result.decision}
              reasons={result.reasons}
              persona={persona}
              amount={lastRequest?.amount ?? 0}
              category={(lastRequest?.category ?? 'other') as Category}
              monthlyIncome={lastRequest?.monthly_income ?? 0}
              goalActive={lastRequest?.goal_active ?? false}
              timeCost={
                lastRequest && lastRequest.hourly_income > 0 && lastRequest.amount > 0
                  ? {
                      hours: Number(
                        (lastRequest.amount / lastRequest.hourly_income).toFixed(2)
                      ),
                      label: `${Number(
                        (lastRequest.amount / lastRequest.hourly_income).toFixed(2)
                      )} hours of your work`,
                    }
                  : null
              }
              onShowReasons={() => setShowReasons(true)}
              onReset={() => setResult(null)}
            />
          ) : (
            <>
              <PersonaToggle />
              <IntentForm
                persona={persona}
                onSubmit={handleSubmit}
                isLoading={isLoading}
              />
            </>
          )}

          {/* Sandbox Ledger */}
          {!loggedOut && ledger.length > 0 && (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle className="text-base">Sandbox Ledger</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border">
                {ledger.slice(0, 8).map((entry, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="font-mono font-medium">
                      ₹{Number(entry.amount).toLocaleString('en-IN')}
                    </span>
                    <Badge variant="outline">{entry.decision}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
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
