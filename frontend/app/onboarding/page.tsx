'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calculator,
  LogIn,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';

import { Navbar } from '@/components/clar/navbar';
import { ErrorDisplay } from '@/components/clar/error-display';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { API_BASE_URL, getToken, type Persona } from '@/lib/api/client';
import { usePersona } from '@/contexts/PersonaContext';
import { cn } from '@/lib/utils';

type OnboardingPersonaId = 'student' | 'salaried' | 'freelancer' | 'family';

interface PersonaOption {
  id: OnboardingPersonaId;
  label: string;
  line: string;
  contextFallback: Persona;
}

const PERSONA_OPTIONS: PersonaOption[] = [
  {
    id: 'student',
    label: 'Student',
    line: 'Plain, encouraging nudges for tight budgets and first habits.',
    contextFallback: 'aspirant',
  },
  {
    id: 'salaried',
    label: 'Salaried',
    line: 'Steady, practical framing around monthly paychecks and bills.',
    contextFallback: 'senior',
  },
  {
    id: 'freelancer',
    label: 'Freelancer',
    line: 'Buffer-aware framing for variable income and irregular months.',
    contextFallback: 'aspirant',
  },
  {
    id: 'family',
    label: 'Family',
    line: 'Household-first framing for shared priorities and commitments.',
    contextFallback: 'family',
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { setPersona } = usePersona();

  const [mounted, setMounted] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [monthlyIncome, setMonthlyIncome] = useState('30000');
  const [hourlyIncome, setHourlyIncome] = useState('');
  const [selectedPersona, setSelectedPersona] =
    useState<OnboardingPersonaId>('salaried');
  const [goalActive, setGoalActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      setLoadingProfile(false);
      return;
    }

    let cancelled = false;
    fetch(`${API_BASE_URL}/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((profile) => {
        if (cancelled || !profile) return;
        if (profile.monthly_income != null) {
          setMonthlyIncome(String(profile.monthly_income));
        }
        if (profile.hourly_income != null) {
          setHourlyIncome(String(profile.hourly_income));
        }
        if (profile.goal_active != null) {
          setGoalActive(Boolean(profile.goal_active));
        }
        if (
          profile.persona === 'student' ||
          profile.persona === 'salaried' ||
          profile.persona === 'freelancer' ||
          profile.persona === 'family'
        ) {
          setSelectedPersona(profile.persona);
        }
      })
      .catch(() => {
        // Profile endpoint may not be seeded yet; keep sensible defaults
      })
      .finally(() => {
        if (!cancelled) setLoadingProfile(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAutoFillHourly = () => {
    const monthly = Number(monthlyIncome);
    if (!Number.isFinite(monthly) || monthly <= 0) return;
    const computed = Math.round(monthly / 160);
    setHourlyIncome(String(computed));
  };

  const handleSkip = () => {
    router.push('/overview');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      return;
    }

    const monthlyVal = Number(monthlyIncome);
    const hourlyVal = hourlyIncome.trim()
      ? Number(hourlyIncome)
      : Math.round(monthlyVal / 160);

    if (!Number.isFinite(monthlyVal) || monthlyVal < 0) {
      setError('Please enter a valid monthly income.');
      return;
    }
    if (!Number.isFinite(hourlyVal) || hourlyVal < 0) {
      setError('Please enter a valid hourly earnings amount.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          monthly_income: monthlyVal,
          hourly_income: hourlyVal,
          persona: selectedPersona,
          goal_active: goalActive,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        setLoggedOut(true);
        return;
      }

      if (!res.ok) {
        throw new Error('Could not save your preferences. Please try again.');
      }

      const matched = PERSONA_OPTIONS.find((p) => p.id === selectedPersona);
      if (matched) {
        setPersona(matched.contextFallback);
      }

      router.push('/overview');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your preferences. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              30-second setup
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Set your baseline
            </h1>
            <p className="text-sm text-muted-foreground">
              So your spending checks are prefilled every time. You can add these later in Settings.
            </p>
          </div>

          {!mounted || loadingProfile ? (
            <Card className="border border-border">
              <CardHeader>
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-64 mt-2" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ) : loggedOut ? (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Sign in to continue</CardTitle>
                <CardDescription>
                  Log in first so CLAR can save your baseline to your account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/login">
                  <Button className="w-full sm:w-auto gap-2">
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Sign In
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <ErrorDisplay message={error} onRetry={() => setError(null)} />
              )}

              <Card className="border border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Income &amp; Work-Hours</CardTitle>
                  <CardDescription>
                    Used locally to translate rupees into hours of your time.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="onboarding-monthly-income">
                      Monthly income (₹)
                    </Label>
                    <Input
                      id="onboarding-monthly-income"
                      type="number"
                      min="0"
                      step="100"
                      inputMode="numeric"
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(e.target.value)}
                      placeholder="30000"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="onboarding-hourly-income">
                        Hourly earnings (₹)
                      </Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAutoFillHourly}
                        className="h-7 text-xs gap-1.5"
                      >
                        <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                        Auto-fill
                      </Button>
                    </div>
                    <Input
                      id="onboarding-hourly-income"
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={hourlyIncome}
                      onChange={(e) => setHourlyIncome(e.target.value)}
                      placeholder="188"
                    />
                    <p className="text-xs text-muted-foreground">
                      Monthly income / 160 hours
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-accent" aria-hidden="true" />
                    Choose your tone
                  </CardTitle>
                  <CardDescription>
                    This changes the words, never the verdict
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div
                    role="radiogroup"
                    aria-label="Persona tone"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                  >
                    {PERSONA_OPTIONS.map((option) => {
                      const active = selectedPersona === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setSelectedPersona(option.id)}
                          className={cn(
                            'text-left rounded-lg border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                            active
                              ? 'border-accent bg-accent/10'
                              : 'border-border bg-card hover:bg-muted/50'
                          )}
                        >
                          <div className="font-medium text-sm">{option.label}</div>
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                            {option.line}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border shadow-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <Label
                        htmlFor="onboarding-goal-toggle"
                        className="text-base font-medium flex items-center gap-2 cursor-pointer"
                      >
                        <Target className="h-4 w-4 text-accent" aria-hidden="true" />
                        I&apos;m saving toward a goal
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Checks will factor in whether a purchase delays your active goal.
                      </p>
                    </div>
                    <Switch
                      id="onboarding-goal-toggle"
                      checked={goalActive}
                      onCheckedChange={setGoalActive}
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleSkip}
                  disabled={saving}
                  className="text-muted-foreground"
                >
                  Skip — You can add these later in Settings
                </Button>
                <Button type="submit" disabled={saving} className="gap-2">
                  {saving ? 'Saving...' : 'Save & Continue'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
