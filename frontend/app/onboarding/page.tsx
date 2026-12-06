'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Calculator, LogIn } from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { TimeRibbon } from '@/components/clar/time-ribbon';
import { ProgressBar } from '@/components/clar/progress-bar';
import { Vessel } from '@/components/clar/vessel';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { fetchUserProfile, saveUserProfile, useSession } from '@/contexts/SessionContext';
import { usePersona } from '@/contexts/PersonaContext';
import { APIError, getToken, type Persona } from '@/lib/api/client';
import { ease } from '@/lib/motion';
import { cn } from '@/lib/utils';

const PERSONA_OPTIONS: Array<{ id: Persona; label: string; line: string }> = [
  {
    id: 'aspirant',
    label: 'Aspirant / Student',
    line: 'Clear, calm framing for tight budgets and steady habits.',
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
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [dir, setDir] = useState<1 | -1>(1);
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
      router.push('/overview');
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

  const parsedHourly = Number(hourlyEarnings) || 250;
  const previewHours = parsedHourly > 0 ? Number((4000 / parsedHourly).toFixed(1)) : 0;

  return (
    <PageShell
      width="max-w-[680px]"
      title="Set your baseline numbers"
      subtitle="Three quick steps so CLAR can calculate work hours and budget share cleanly."
      action={
        <Button asChild variant="ghost" size="sm" className="min-h-[36px] rounded-xl text-ink-2">
          <Link href="/check">Skip for now</Link>
        </Button>
      }
    >
        {!mounted || loading ? (
          <Skeleton variant="panel" className="h-72" />
        ) : !hasToken ? (
          <Reveal>
            <div className="raised rounded-[24px] p-6 space-y-4">
              <h2 className="text-xl font-semibold font-display text-ink">
                Sign in to save your setup
              </h2>
              <p className="text-sm text-ink-2">
                You can also run a quick check right away without an account.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="btn-primary">
                  <Link href="/login?next=/onboarding">
                    <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                    Sign in
                  </Link>
                </Button>
                <Button asChild variant="outline" className="min-h-[44px] rounded-xl bg-surface">
                  <Link href="/check">Run a guest check</Link>
                </Button>
              </div>
            </div>
          </Reveal>
        ) : (
          <Reveal>
            <form onSubmit={handleSave} className="space-y-6">
              {error && <ErrorState message={error} />}

              <div className="glass gborder rounded-2xl p-4 space-y-2">
                <ProgressBar
                  value={step}
                  max={3}
                  label={`Step ${step} of 3`}
                  valueLabel={`${Math.round((step / 3) * 100)}%`}
                  tone="clarity"
                />
              </div>

              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 1, x: dir * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 1, x: -dir * 24 }}
                    transition={{ duration: 0.24, ease }}
                    className="raised rounded-[24px] p-6 space-y-5"
                  >
                    <h2 className="font-display text-xl font-semibold text-ink">
                      1. Your income and hourly rate
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="onb-monthly">Monthly take-home (₹)</Label>
                        <Input
                          id="onb-monthly"
                          type="number"
                          min={1}
                          value={monthlyIncome}
                          onChange={(e) => setMonthlyIncome(e.target.value)}
                          className="h-11 rounded-xl tabular-nums"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor="onb-hourly">Hourly earnings (₹)</Label>
                          <button
                            type="button"
                            onClick={handleAutoHourly}
                            className="inline-flex items-center gap-1 text-xs font-medium text-brand-text hover:underline"
                          >
                            <Calculator className="h-3 w-3" aria-hidden="true" />
                            Work it out for me
                          </button>
                        </div>
                        <Input
                          id="onb-hourly"
                          type="number"
                          min={1}
                          value={hourlyEarnings}
                          onChange={(e) => setHourlyEarnings(e.target.value)}
                          className="h-11 rounded-xl tabular-nums"
                          required
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-line bg-canvas-2 p-4 space-y-2">
                      <p className="text-xs font-medium text-ink-2">
                        Live preview: what a ₹4,000 spend costs at {hourlyEarnings || 0}/hr
                      </p>
                      <TimeRibbon
                        hours={previewHours}
                        hourlyRate={parsedHourly}
                        amount={4000}
                        animate={false}
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="button"
                        onClick={() => {
                          setDir(1);
                          setStep(2);
                        }}
                        className="btn-primary"
                      >
                        Continue to budget
                      </Button>
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 1, x: dir * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 1, x: -dir * 24 }}
                    transition={{ duration: 0.24, ease }}
                    className="raised rounded-[24px] p-6 space-y-5"
                  >
                    <h2 className="font-display text-xl font-semibold text-ink">
                      2. Monthly budget and essentials
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="onb-budget">Monthly flexible budget (₹)</Label>
                        <Input
                          id="onb-budget"
                          type="number"
                          min={0}
                          value={discretionaryBudget}
                          onChange={(e) => setDiscretionaryBudget(e.target.value)}
                          className="h-11 rounded-xl tabular-nums"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="onb-essential">Essential expenses (₹)</Label>
                        <Input
                          id="onb-essential"
                          type="number"
                          min={0}
                          value={essentialExpenses}
                          onChange={(e) => setEssentialExpenses(e.target.value)}
                          className="h-11 rounded-xl tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-line bg-canvas-2 p-4 flex items-center gap-4">
                      <Vessel
                        level={Math.min(
                          100,
                          Math.max(
                            8,
                            Math.round(
                              ((Number(discretionaryBudget) || 0) /
                                Math.max(Number(monthlyIncome) || 1, 1)) *
                                100
                            )
                          )
                        )}
                        hue="brand"
                        label="Flexible share"
                        valueText={`${Math.min(
                          100,
                          Math.round(
                            ((Number(discretionaryBudget) || 0) /
                              Math.max(Number(monthlyIncome) || 1, 1)) *
                              100
                          )
                        )}%`}
                        size="sm"
                        showLabel={false}
                      />
                      <div className="space-y-1 text-xs text-ink-2">
                        <p className="font-semibold text-ink">Flexible budget preview</p>
                        <p>
                          Shows how much of your take-home stays flexible after essential monthly bills.
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-between gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setDir(-1);
                          setStep(1);
                        }}
                        className="min-h-[44px] rounded-xl"
                      >
                        Back
                      </Button>
                      <Button
                        type="button"
                        onClick={() => {
                          setDir(1);
                          setStep(3);
                        }}
                        className="btn-primary"
                      >
                        Continue to style
                      </Button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 1, x: dir * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 1, x: -dir * 24 }}
                    transition={{ duration: 0.24, ease }}
                    className="raised rounded-[24px] p-6 space-y-5"
                  >
                    <div className="space-y-1">
                      <h2 className="font-display text-xl font-semibold text-ink">
                        3. Framing perspective
                      </h2>
                      <p className="text-xs text-ink-2">
                        Changes wording only; the five engine thresholds stay identical.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {PERSONA_OPTIONS.map((option) => {
                        const active = selectedPersona === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => setSelectedPersona(option.id)}
                            className={cn(
                              'rounded-xl border p-4 text-left transition-colors',
                              active
                                ? 'border-brand bg-brand/10'
                                : 'border-line bg-canvas-2/50 hover:border-brand/50'
                            )}
                          >
                            <p className="text-sm font-semibold text-ink">{option.label}</p>
                            <p className="text-xs text-ink-2 mt-0.5">{option.line}</p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex justify-between gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setDir(-1);
                          setStep(2);
                        }}
                        className="min-h-[44px] rounded-xl"
                      >
                        Back
                      </Button>
                      <LiquidButton type="submit" disabled={saving}>
                        {saving ? 'Saving...' : 'Save and open overview'}
                      </LiquidButton>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </Reveal>
        )}
      </PageShell>
  );
}
