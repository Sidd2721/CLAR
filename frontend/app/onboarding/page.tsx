'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Calculator, Check, LogIn } from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { TimeRibbon } from '@/components/clar/time-ribbon';
import { Vessel } from '@/components/clar/vessel';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { fetchUserProfile, saveUserProfile, useSession } from '@/contexts/SessionContext';
import { usePersona } from '@/contexts/PersonaContext';
import { APIError, getToken, type Persona } from '@/lib/api/client';
import { EASE_STANDARD, getMotionTransition, useFxConfig } from '@/lib/motion';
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

const STEP_META = [
  { step: 1 as const, label: 'Income and hourly rate', level: 34 },
  { step: 2 as const, label: 'Budget and essentials', level: 68 },
  { step: 3 as const, label: 'Wording style', level: 100 },
];

function OnboardingPageContent() {
  const router = useRouter();
  const { setPersona } = usePersona();
  const { isSignedIn, handleSessionExpired } = useSession();
  const { fx, isOff } = useFxConfig();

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

    const parsedMonthly = Number(monthlyIncome);
    const parsedHourly = Number(hourlyEarnings);
    const monthly = Number.isFinite(parsedMonthly) && parsedMonthly > 0 ? parsedMonthly : 40000;
    const hourly = Number.isFinite(parsedHourly) && parsedHourly > 0 ? parsedHourly : 250;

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
      toast.success('Setup saved.');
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
  const currentStepMeta = STEP_META.find((s) => s.step === step) ?? STEP_META[0];
  const stepTransition = getMotionTransition('soft', fx);

  return (
    <PageShell
      width="max-w-[780px]"
      title="Set your baseline numbers"
      subtitle="Three optional steps so CLAR can calculate work hours and budget share cleanly."
      action={
        <Button asChild variant="ghost" size="sm" className="min-h-[40px] rounded-[12px] text-ink-2">
          <Link href="/check">Skip for now</Link>
        </Button>
      }
    >
      {!mounted || loading ? (
        <Skeleton variant="panel" className="h-72" />
      ) : !hasToken ? (
        <Reveal>
          <Card tier="raised" className="rounded-[24px] p-6 space-y-4">
            <h2 className="text-xl font-semibold font-display text-ink">
              Sign in to save your setup
            </h2>
            <p className="text-sm text-ink-2">
              You can also run a quick check right away without an account.
            </p>
            <div className="flex flex-wrap gap-3">
              <LiquidButton asChild>
                <Link href="/login?next=/onboarding">
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign in
                </Link>
              </LiquidButton>
              <Button asChild variant="outline" className="min-h-[44px] rounded-[12px]">
                <Link href="/check">Run a guest check</Link>
              </Button>
            </div>
          </Card>
        </Reveal>
      ) : (
        <Reveal>
          <form onSubmit={handleSave} className="space-y-6">
            {error && <ErrorState message={error} />}

            {/* Signature moment: Vessel stepper filling per step */}
            <Card tier="glass" glassTier="a" className="rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="shrink-0 flex justify-center">
                <Vessel
                  level={currentStepMeta.level}
                  hue="brand"
                  label={`Setup step ${step} of 3`}
                  valueText={`${currentStepMeta.level}%`}
                  size="sm"
                  showLabel={false}
                />
              </div>

              <div className="flex-1 min-w-0 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-base font-semibold text-ink">
                    Step {step} of 3: {currentStepMeta.label}
                  </p>
                  <span className="text-xs text-ink-3 clar-num tabular-nums">
                    {currentStepMeta.level}%
                  </span>
                </div>

                <nav aria-label="Onboarding steps" className="grid grid-cols-3 gap-2">
                  {STEP_META.map((item) => {
                    const active = step === item.step;
                    const passed = step > item.step;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        onClick={() => {
                          setDir(item.step >= step ? 1 : -1);
                          setStep(item.step);
                        }}
                        aria-current={active ? 'step' : undefined}
                        className={cn(
                          'flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 rounded-[10px] text-xs font-medium border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                          active
                            ? 'border-[var(--brand-btn)] bg-[var(--brand-50)] text-ink font-semibold'
                            : passed
                              ? 'border-[var(--hairline)] bg-[var(--panel)] text-[var(--brand-text)]'
                              : 'border-[var(--hairline)] bg-[var(--sunken)]/60 text-ink-2 hover:text-ink'
                        )}
                      >
                        {passed && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        <span className="truncate">{item.step}. {item.label.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </Card>

            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={isOff ? false : { opacity: 0.9, x: dir * 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={isOff ? undefined : { opacity: 0.9, x: -dir * 20 }}
                  transition={stepTransition ?? { duration: 0.24, ease: EASE_STANDARD }}
                >
                  <Card tier="raised" className="rounded-[24px] p-6 space-y-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="font-display text-xl font-semibold text-ink">
                        Your income and hourly rate
                      </h2>
                      <span className="text-xs text-ink-3">Optional</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="onb-monthly">Monthly take-home (₹)</Label>
                        <Input
                          id="onb-monthly"
                          type="number"
                          min={1}
                          value={monthlyIncome}
                          onChange={(e) => setMonthlyIncome(e.target.value)}
                          className="h-11 rounded-[12px] clar-num tabular-nums"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor="onb-hourly">Hourly earnings (₹)</Label>
                          <button
                            type="button"
                            onClick={handleAutoHourly}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-text)] hover:underline rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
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
                          className="h-11 rounded-[12px] clar-num tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--sunken)]/60 p-4 space-y-2">
                      <p className="text-xs font-medium text-ink-2">
                        Example preview: what a ₹4,000 spend costs at ₹{hourlyEarnings || 0}/hr
                      </p>
                      <TimeRibbon
                        hours={previewHours}
                        hourlyRate={parsedHourly}
                        amount={4000}
                        animate={false}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Link
                        href="/check"
                        className="text-sm font-medium text-ink-2 hover:text-ink underline-offset-4 hover:underline"
                      >
                        Skip setup and run a check
                      </Link>
                      <LiquidButton
                        type="button"
                        onClick={() => {
                          setDir(1);
                          setStep(2);
                        }}
                      >
                        Continue to budget
                      </LiquidButton>
                    </div>
                  </Card>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={isOff ? false : { opacity: 0.9, x: dir * 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={isOff ? undefined : { opacity: 0.9, x: -dir * 20 }}
                  transition={stepTransition ?? { duration: 0.24, ease: EASE_STANDARD }}
                >
                  <Card tier="raised" className="rounded-[24px] p-6 space-y-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="font-display text-xl font-semibold text-ink">
                        Monthly budget and essentials
                      </h2>
                      <span className="text-xs text-ink-3">Optional</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="onb-budget">Monthly flexible budget (₹)</Label>
                        <Input
                          id="onb-budget"
                          type="number"
                          min={0}
                          value={discretionaryBudget}
                          onChange={(e) => setDiscretionaryBudget(e.target.value)}
                          className="h-11 rounded-[12px] clar-num tabular-nums"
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
                          className="h-11 rounded-[12px] clar-num tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--sunken)]/60 p-4 flex items-center gap-4">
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
                        className="min-h-[44px] rounded-[12px]"
                      >
                        Back
                      </Button>
                      <LiquidButton
                        type="button"
                        onClick={() => {
                          setDir(1);
                          setStep(3);
                        }}
                      >
                        Continue to style
                      </LiquidButton>
                    </div>
                  </Card>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={isOff ? false : { opacity: 0.9, x: dir * 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={isOff ? undefined : { opacity: 0.9, x: -dir * 20 }}
                  transition={stepTransition ?? { duration: 0.24, ease: EASE_STANDARD }}
                >
                  <Card tier="raised" className="rounded-[24px] p-6 space-y-5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="font-display text-xl font-semibold text-ink">
                          Framing and wording preference
                        </h2>
                        <span className="text-xs text-ink-3">Optional</span>
                      </div>
                      <p className="text-xs text-ink-2">
                        Presentation and wording preference only; the five engine thresholds and verdict scores stay identical across every choice.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3" role="radiogroup" aria-label="Wording perspective">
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
                              'rounded-[14px] border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                              active
                                ? 'border-[var(--brand-btn)] bg-[var(--brand-50)]'
                                : 'border-[var(--hairline)] bg-[var(--sunken)]/50 hover:border-[var(--brand-text)]/50'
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
                        className="min-h-[44px] rounded-[12px]"
                      >
                        Back
                      </Button>
                      <LiquidButton type="submit" loading={saving} disabled={saving}>
                        Save and open overview
                      </LiquidButton>
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </Reveal>
      )}
    </PageShell>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <PageShell
          width="max-w-[780px]"
          title="Set your baseline numbers"
          subtitle="Three optional steps so CLAR can calculate work hours and budget share cleanly."
        >
          <Skeleton variant="panel" className="h-72" />
        </PageShell>
      }
    >
      <OnboardingPageContent />
    </Suspense>
  );
}
