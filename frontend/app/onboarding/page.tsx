'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Calculator, LogIn, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { fetchUserProfile, saveUserProfile, useSession } from '@/contexts/SessionContext';
import { usePersona } from '@/contexts/PersonaContext';
import { APIError, getToken, type Persona } from '@/lib/api/client';
import { cn } from '@/lib/utils';

const PERSONA_OPTIONS: Array<{ id: Persona; label: string; line: string }> = [
  {
    id: 'aspirant',
    label: 'Aspirant / Student',
    line: 'Clear, encouraging framing for tight budgets and steady habits.',
  },
  {
    id: 'senior',
    label: 'Salaried / Senior',
    line: 'Steady, practical framing around monthly paychecks and recurring bills.',
  },
  {
    id: 'family',
    label: 'Family',
    line: 'Household-first framing for shared priorities and commitments.',
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { setPersona } = usePersona();
  const { isSignedIn, handleSessionExpired } = useSession();

  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [monthlyIncome, setMonthlyIncome] = useState('40000');
  const [hourlyEarnings, setHourlyEarnings] = useState('250');
  const [discretionaryBudget, setDiscretionaryBudget] = useState('15000');
  const [essentialExpenses, setEssentialExpenses] = useState('18000');
  const [selectedPersona, setSelectedPersona] = useState<Persona>('aspirant');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));

  useEffect(() => {
    if (!hasToken) {
      setLoading(false);
      return;
    }
    let active = true;
    fetchUserProfile()
      .then((profile) => {
        if (!active || !profile) return;
        if (profile.monthly_income > 0) setMonthlyIncome(String(profile.monthly_income));
        if (profile.hourly_earnings > 0) setHourlyEarnings(String(profile.hourly_earnings));
        if (profile.discretionary_budget > 0) {
          setDiscretionaryBudget(String(profile.discretionary_budget));
        }
        if (profile.essential_expenses > 0) {
          setEssentialExpenses(String(profile.essential_expenses));
        }
        setSelectedPersona(profile.persona);
      })
      .catch((err) => {
        if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
          handleSessionExpired();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hasToken, handleSessionExpired]);

  const handleAutoHourly = () => {
    const monthly = Number(monthlyIncome);
    if (!Number.isFinite(monthly) || monthly <= 0) return;
    setHourlyEarnings(String(Math.max(1, Math.round(monthly / 160))));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const monthly = Number(monthlyIncome);
    const hourly = Number(hourlyEarnings);
    if (!Number.isFinite(monthly) || monthly <= 0 || !Number.isFinite(hourly) || hourly <= 0) {
      setError('Enter monthly income and hourly earnings above ₹0.');
      return;
    }

    setSaving(true);
    try {
      await saveUserProfile({
        monthly_income: monthly,
        hourly_earnings: hourly,
        discretionary_budget: Math.max(0, Number(discretionaryBudget) || 0),
        essential_expenses: Math.max(0, Number(essentialExpenses) || 0),
        persona: selectedPersona,
      });
      setPersona(selectedPersona);
      toast.success('Profile setup saved.');
      router.push('/check');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not save setup.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-24 md:pb-12">
        <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
          <header className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--clarity)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              First-run setup
            </span>
            <h1 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
              Set your baseline numbers
            </h1>
            <p className="text-base text-muted-foreground">
              These four numbers let CLAR calculate work hours and budget share cleanly.
            </p>
          </header>

          {!mounted || loading ? (
            <Skeleton variant="panel" className="h-72" />
          ) : !hasToken ? (
            <div className="rounded-[16px] border border-border bg-card p-6 space-y-4">
              <h2 className="text-xl font-semibold font-display text-foreground">
                Sign in to save your setup
              </h2>
              <p className="text-sm text-muted-foreground">
                You can also run a quick check right away without an account.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="min-h-[44px] rounded-[10px]">
                  <Link href="/login?next=/onboarding">
                    <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                    Sign in
                  </Link>
                </Button>
                <Button asChild variant="outline" className="min-h-[44px] rounded-[10px] bg-card">
                  <Link href="/check">Run a guest check</Link>
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              {error && <ErrorState message={error} />}

              <div className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="onb-monthly">Monthly take-home (₹)</Label>
                    <Input
                      id="onb-monthly"
                      type="number"
                      min={1}
                      required
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="onb-hourly">Hourly earnings (₹)</Label>
                      <button
                        type="button"
                        onClick={handleAutoHourly}
                        className="inline-flex items-center gap-1 text-xs text-[var(--clarity)] hover:underline"
                      >
                        <Calculator className="h-3 w-3" aria-hidden="true" />
                        Estimate ÷ 160h
                      </button>
                    </div>
                    <Input
                      id="onb-hourly"
                      type="number"
                      min={1}
                      required
                      value={hourlyEarnings}
                      onChange={(e) => setHourlyEarnings(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="onb-disc">Monthly flexible budget (₹)</Label>
                    <Input
                      id="onb-disc"
                      type="number"
                      min={0}
                      value={discretionaryBudget}
                      onChange={(e) => setDiscretionaryBudget(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="onb-essential">Essential monthly bills (₹)</Label>
                    <Input
                      id="onb-essential"
                      type="number"
                      min={0}
                      value={essentialExpenses}
                      onChange={(e) => setEssentialExpenses(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-3">
                <h2 className="text-base font-semibold font-display text-foreground">
                  Perspective wording
                </h2>
                <p className="text-xs text-muted-foreground">
                  Changes framing tone only. All five deterministic rules stay identical.
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  {PERSONA_OPTIONS.map((opt) => {
                    const selected = selectedPersona === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedPersona(opt.id)}
                        className={cn(
                          'w-full rounded-[10px] border p-3.5 text-left transition-colors',
                          selected
                            ? 'border-2 border-[var(--clarity)] bg-[var(--clarity)]/8'
                            : 'border-input bg-card hover:border-foreground/50'
                        )}
                      >
                        <p className="text-sm font-medium text-foreground">{opt.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{opt.line}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button type="submit" disabled={saving} className="w-full min-h-[48px] rounded-[10px]">
                {saving ? 'Saving...' : 'Save and run your first check'}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </form>
          )}
        </div>
      </main>

      <BottomBar />
    </div>
  );
}
