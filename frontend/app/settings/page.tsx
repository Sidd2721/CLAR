'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Calculator,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  LogIn,
  Monitor,
  Moon,
  Save,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
  UserCheck,
} from 'lucide-react';

import { Navbar } from '@/components/clar/navbar';
import { ErrorDisplay } from '@/components/clar/error-display';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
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
import {
  API_BASE_URL,
  clearToken,
  getToken,
  type Persona,
} from '@/lib/api/client';
import { usePersona } from '@/contexts/PersonaContext';
import { cn } from '@/lib/utils';

type SettingsPersonaId = 'student' | 'salaried' | 'freelancer' | 'family';

interface PersonaChoice {
  id: SettingsPersonaId;
  label: string;
  line: string;
  contextFallback: Persona;
}

const PERSONA_CHOICES: PersonaChoice[] = [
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

const CURSOR_EFFECTS_KEY = 'clar_cursor_effects';

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { setPersona } = usePersona();

  const [mounted, setMounted] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Profile fields
  const [monthlyIncome, setMonthlyIncome] = useState('30000');
  const [hourlyIncome, setHourlyIncome] = useState('188');
  const [dailySpendCount, setDailySpendCount] = useState('3');
  const [monthlyMicroSpend, setMonthlyMicroSpend] = useState('2000');
  const [goalActive, setGoalActive] = useState(true);
  const [selectedPersona, setSelectedPersona] =
    useState<SettingsPersonaId>('salaried');

  const [savingProfile, setSavingProfile] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Cursor effects switch (client preference)
  const [cursorEffects, setCursorEffects] = useState(true);

  // Export & Delete
  const [exportingData, setExportingData] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [deletingData, setDeletingData] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      setLoading(false);
      return;
    }

    setLoggedOut(false);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/profile`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (res.status === 401 || res.status === 403) {
        setLoggedOut(true);
        return;
      }

      if (res.ok) {
        const profile = await res.json();
        if (profile.monthly_income != null) {
          setMonthlyIncome(String(profile.monthly_income));
        }
        if (profile.hourly_income != null) {
          setHourlyIncome(String(profile.hourly_income));
        }
        if (profile.daily_spend_count != null) {
          setDailySpendCount(String(profile.daily_spend_count));
        }
        if (profile.monthly_micro_spend_total != null) {
          setMonthlyMicroSpend(String(profile.monthly_micro_spend_total));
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
        } else if (profile.persona === 'aspirant') {
          setSelectedPersona('student');
        } else if (profile.persona === 'senior') {
          setSelectedPersona('salaried');
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load profile settings.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const storedCursor = localStorage.getItem(CURSOR_EFFECTS_KEY);
      if (storedCursor !== null) {
        setCursorEffects(storedCursor !== 'false');
      }
    }
    loadProfile();
  }, [loadProfile]);

  const handleAutoFillHourly = () => {
    const monthly = Number(monthlyIncome);
    if (!Number.isFinite(monthly) || monthly <= 0) return;
    setHourlyIncome(String(Math.round(monthly / 160)));
  };

  const handleCursorEffectsChange = (checked: boolean) => {
    setCursorEffects(checked);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CURSOR_EFFECTS_KEY, String(checked));
      window.dispatchEvent(
        new CustomEvent('clar:cursor-effects', { detail: { enabled: checked } })
      );
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(null);
    setSaveError(null);

    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      return;
    }

    const monthlyVal = Number(monthlyIncome);
    const hourlyVal = Number(hourlyIncome);
    const dailyCountVal = Number(dailySpendCount);
    const microSpendVal = Number(monthlyMicroSpend);

    if (!Number.isFinite(monthlyVal) || monthlyVal < 0) {
      setSaveError('Please enter a valid monthly income.');
      return;
    }
    if (!Number.isFinite(hourlyVal) || hourlyVal < 0) {
      setSaveError('Please enter a valid hourly earnings amount.');
      return;
    }

    setSavingProfile(true);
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
          daily_spend_count: Number.isFinite(dailyCountVal) ? dailyCountVal : 0,
          monthly_micro_spend_total: Number.isFinite(microSpendVal)
            ? microSpendVal
            : 0,
          goal_active: goalActive,
          persona: selectedPersona,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        setLoggedOut(true);
        return;
      }

      if (!res.ok) {
        throw new Error('Could not save profile settings. Please try again.');
      }

      const choice = PERSONA_CHOICES.find((p) => p.id === selectedPersona);
      if (choice) {
        setPersona(choice.contextFallback);
      }
      setSaveSuccess('Profile & tone saved. Your check form will prefill automatically.');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save settings.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExportMyData = async () => {
    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      return;
    }

    setExportingData(true);
    setExportMessage(null);
    try {
      const res = await fetch(`${API_BASE_URL}/me/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        setLoggedOut(true);
        return;
      }
      if (!res.ok) {
        throw new Error('Export is unavailable right now.');
      }

      const data = await res.json();
      const jsonText = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clar-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportMessage('Your data JSON has been downloaded.');
    } catch (err) {
      setExportMessage(
        err instanceof Error ? err.message : 'Failed to export data.'
      );
    } finally {
      setExportingData(false);
    }
  };

  const handleDeleteMyData = async () => {
    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      return;
    }

    setDeletingData(true);
    setDeleteError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/me`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok && res.status !== 204) {
        throw new Error('Could not delete account data. Please try again.');
      }

      clearToken();
      if (typeof window !== 'undefined') {
        localStorage.removeItem('clar_persona');
        localStorage.removeItem(CURSOR_EFFECTS_KEY);
      }
      setDeleteDialogOpen(false);
      router.push('/login');
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete account data.'
      );
    } finally {
      setDeletingData(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Settings &amp; Privacy
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage your prefill numbers, tone, appearance, and full data control.
            </p>
          </div>

          {!mounted || loading ? (
            <div className="space-y-4">
              <Skeleton className="h-56 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-36 w-full rounded-xl" />
            </div>
          ) : loggedOut ? (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Sign in to manage Settings</CardTitle>
                <CardDescription>
                  Sign in to edit your profile defaults, export your data, or delete your account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/login">
                  <Button className="gap-2">
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Sign In
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : error ? (
            <ErrorDisplay message={error} onRetry={loadProfile} />
          ) : (
            <div className="space-y-6">
              {/* Profile & Tone Form */}
              <form onSubmit={handleSaveProfile} className="space-y-6">
                <Card className="border border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg">Financial Baseline</CardTitle>
                    <CardDescription>
                      These numbers prefill your spending check form so you do not have to retype them.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {saveError && (
                      <div
                        role="alert"
                        className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                      >
                        {saveError}
                      </div>
                    )}
                    {saveSuccess && (
                      <div
                        role="status"
                        className="rounded-md border border-[var(--verdict-allow-border)] bg-[var(--verdict-allow-bg)] px-3 py-2 text-xs text-[var(--verdict-allow)] flex items-center gap-2"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{saveSuccess}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="settings-monthly-income">
                          Monthly income (₹)
                        </Label>
                        <Input
                          id="settings-monthly-income"
                          type="number"
                          min="0"
                          step="100"
                          inputMode="numeric"
                          value={monthlyIncome}
                          onChange={(e) => setMonthlyIncome(e.target.value)}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor="settings-hourly-income">
                            Hourly earnings (₹)
                          </Label>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleAutoFillHourly}
                            className="h-7 text-xs gap-1"
                          >
                            <Calculator className="h-3 w-3" aria-hidden="true" />
                            Auto-fill
                          </Button>
                        </div>
                        <Input
                          id="settings-hourly-income"
                          type="number"
                          min="0"
                          step="1"
                          inputMode="numeric"
                          value={hourlyIncome}
                          onChange={(e) => setHourlyIncome(e.target.value)}
                          required
                        />
                        <p className="text-xs text-muted-foreground">
                          Monthly income / 160 hours
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="settings-daily-spends">
                          Typical daily spends
                        </Label>
                        <Input
                          id="settings-daily-spends"
                          type="number"
                          min="0"
                          step="1"
                          inputMode="numeric"
                          value={dailySpendCount}
                          onChange={(e) => setDailySpendCount(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="settings-micro-spend">
                          Monthly small spends total (₹)
                        </Label>
                        <Input
                          id="settings-micro-spend"
                          type="number"
                          min="0"
                          step="100"
                          inputMode="numeric"
                          value={monthlyMicroSpend}
                          onChange={(e) => setMonthlyMicroSpend(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 pt-2 border-t border-border">
                      <div className="space-y-0.5">
                        <Label htmlFor="settings-goal-active" className="cursor-pointer">
                          Active savings goal mode
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Factor your active goal into spend checks by default.
                        </p>
                      </div>
                      <Switch
                        id="settings-goal-active"
                        checked={goalActive}
                        onCheckedChange={setGoalActive}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Persona Selector */}
                <Card className="border border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-accent" aria-hidden="true" />
                      Persona &amp; Tone
                    </CardTitle>
                    <CardDescription>
                      This changes the words, never the verdict
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div
                      role="radiogroup"
                      aria-label="Persona tone"
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                    >
                      {PERSONA_CHOICES.map((choice) => {
                        const active = selectedPersona === choice.id;
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setSelectedPersona(choice.id)}
                            className={cn(
                              'text-left rounded-lg border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                              active
                                ? 'border-accent bg-accent/10'
                                : 'border-border bg-card hover:bg-muted/50'
                            )}
                          >
                            <div className="font-medium text-sm">
                              {choice.label}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                              {choice.line}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex justify-end pt-2">
                      <Button
                        type="submit"
                        disabled={savingProfile}
                        className="gap-2"
                      >
                        <Save className="h-4 w-4" aria-hidden="true" />
                        {savingProfile ? 'Saving...' : 'Save Settings'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>

              {/* Appearance & Preferences */}
              <Card className="border border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
                    Appearance &amp; Motion
                  </CardTitle>
                  <CardDescription>
                    Customize theme and subtle visual effects.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-2">
                    <Label>Theme</Label>
                    <div
                      role="radiogroup"
                      aria-label="Color theme"
                      className="grid grid-cols-3 gap-2"
                    >
                      {[
                        { id: 'light', label: 'Light', icon: Sun },
                        { id: 'dark', label: 'Dark', icon: Moon },
                        { id: 'system', label: 'System', icon: Monitor },
                      ].map(({ id, label, icon: Icon }) => {
                        const active = theme === id;
                        return (
                          <Button
                            key={id}
                            type="button"
                            variant={active ? 'secondary' : 'outline'}
                            size="sm"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setTheme(id)}
                            className="gap-1.5"
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                            {label}
                          </Button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-3 border-t border-border">
                    <div className="space-y-0.5">
                      <Label
                        htmlFor="settings-cursor-effects"
                        className="cursor-pointer"
                      >
                        Cursor effects
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        A thin ring follows your mouse. Turn off if you find it distracting.
                      </p>
                    </div>
                    <Switch
                      id="settings-cursor-effects"
                      checked={cursorEffects}
                      onCheckedChange={handleCursorEffectsChange}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Data Sources */}
              <Card className="border border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Database className="h-4 w-4 text-accent" aria-hidden="true" />
                    Benchmark Data Sources
                  </CardTitle>
                  <CardDescription>
                    Inspect where gold, fixed deposit, festival, and currency context numbers come from.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    These never change a verdict. They are context only.
                  </p>
                  <Link href="/data-sources">
                    <Button variant="outline" size="sm" className="gap-1.5">
                      View Data Sources
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              {/* Privacy: Export & Delete */}
              <Card className="border border-destructive/30 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-destructive" aria-hidden="true" />
                    Your Data &amp; Privacy
                  </CardTitle>
                  <CardDescription>
                    CLAR never connects to banks or tracks transactions. You own everything stored here.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
                    <div className="space-y-0.5">
                      <div className="text-sm font-medium">Export my data</div>
                      <p className="text-xs text-muted-foreground">
                        Download a complete JSON copy of your profile, goals, checks, and outcomes.
                      </p>
                      {exportMessage && (
                        <p className="text-xs text-accent pt-1">
                          {exportMessage}
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleExportMyData}
                      disabled={exportingData}
                      className="gap-2 shrink-0"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {exportingData ? 'Exporting...' : 'Export my data'}
                    </Button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-sm font-medium text-destructive">
                        Delete my data
                      </div>
                      <p className="text-xs text-muted-foreground">
                        This permanently deletes your profile, goals, checks and outcomes. This cannot be undone.
                      </p>
                    </div>

                    <AlertDialog
                      open={deleteDialogOpen}
                      onOpenChange={setDeleteDialogOpen}
                    >
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="destructive"
                          className="gap-2 shrink-0"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Delete my data
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Permanently delete all your CLAR data?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This permanently deletes your profile, goals, checks and outcomes. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        {deleteError && (
                          <p className="text-xs text-destructive" role="alert">
                            {deleteError}
                          </p>
                        )}
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={deletingData}>
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={(e) => {
                              e.preventDefault();
                              handleDeleteMyData();
                            }}
                            disabled={deletingData}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {deletingData
                              ? 'Deleting...'
                              : 'Yes, delete everything'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
