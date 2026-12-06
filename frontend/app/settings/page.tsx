'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, LogIn, Monitor, Moon, Save, ShieldAlert, Sun, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { Banner } from '@/components/clar/banner';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

import { usePersona } from '@/contexts/PersonaContext';
import {
  clearLegacyLocalData,
  deleteAccountAndSignOut,
  downloadProfileExport,
  fetchUserProfile,
  inspectLegacyLocalData,
  saveGoalToApi,
  saveUserProfile,
  useSession,
} from '@/contexts/SessionContext';
import { APIError, getToken, type Persona } from '@/lib/api/client';
import { cn } from '@/lib/utils';

const PERSONA_CHOICES: Array<{ id: Persona; label: string; line: string }> = [
  {
    id: 'aspirant',
    label: 'Aspirant / Student',
    line: 'Plain, encouraging wording for building steady habits.',
  },
  {
    id: 'senior',
    label: 'Salaried / Senior',
    line: 'Practical framing around monthly paychecks and buffers.',
  },
  {
    id: 'family',
    label: 'Family',
    line: 'Household-first framing for shared priorities.',
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const { setPersona } = usePersona();
  const { isSignedIn, cursorEnabled, setCursorEnabled, handleSessionExpired, refreshAuth } =
    useSession();

  const [mounted, setMounted] = useState(false);
  const [monthlyIncome, setMonthlyIncome] = useState('40000');
  const [hourlyEarnings, setHourlyEarnings] = useState('250');
  const [discretionaryBudget, setDiscretionaryBudget] = useState('15000');
  const [essentialExpenses, setEssentialExpenses] = useState('18000');
  const [spendsPerDay, setSpendsPerDay] = useState('2');
  const [smallSpendTotal, setSmallSpendTotal] = useState('1500');
  const [selectedPersona, setSelectedPersona] = useState<Persona>('aspirant');

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [hasLegacyData, setHasLegacyData] = useState(false);

  useEffect(() => {
    setMounted(true);
    setHasLegacyData(Boolean(inspectLegacyLocalData()));
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));

  const profileQuery = useQuery({
    queryKey: ['user-profile'],
    queryFn: fetchUserProfile,
    enabled: hasToken,
    staleTime: 30_000,
  });

  useEffect(() => {
    const err = profileQuery.error;
    if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
      handleSessionExpired();
    }
  }, [profileQuery.error, handleSessionExpired]);

  useEffect(() => {
    const p = profileQuery.data;
    if (!p) return;
    if (p.monthly_income > 0) setMonthlyIncome(String(p.monthly_income));
    if (p.hourly_earnings > 0) setHourlyEarnings(String(p.hourly_earnings));
    if (p.discretionary_budget >= 0) setDiscretionaryBudget(String(p.discretionary_budget));
    if (p.essential_expenses >= 0) setEssentialExpenses(String(p.essential_expenses));
    setSpendsPerDay(String(p.spends_per_day));
    setSmallSpendTotal(String(p.small_spend_total));
    setSelectedPersona(p.persona);
  }, [profileQuery.data]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await saveUserProfile({
        monthly_income: Number(monthlyIncome) || 0,
        hourly_earnings: Number(hourlyEarnings) || 0,
        discretionary_budget: Number(discretionaryBudget) || 0,
        essential_expenses: Number(essentialExpenses) || 0,
        spends_per_day: Number(spendsPerDay) || 0,
        small_spend_total: Number(smallSpendTotal) || 0,
        persona: selectedPersona,
      });
      setPersona(updated.persona);
      queryClient.setQueryData(['user-profile'], updated);
      toast.success('Profile and preferences saved.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleImportLegacy = async () => {
    const legacy = inspectLegacyLocalData();
    if (!legacy) {
      setHasLegacyData(false);
      return;
    }
    try {
      if (legacy.goalDraft) {
        await saveGoalToApi(legacy.goalDraft);
      }
      if (legacy.persona) {
        await saveUserProfile({ persona: legacy.persona });
        setSelectedPersona(legacy.persona);
        setPersona(legacy.persona);
      }
      clearLegacyLocalData();
      setHasLegacyData(false);
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['active-goal'] });
      toast.success('Imported older local data to your account and cleared browser cache.');
    } catch {
      toast.error('Could not import older browser data.');
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadProfileExport();
      toast.success('Downloaded your complete JSON export.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error('Could not export your data.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm.trim().toUpperCase() !== 'DELETE') {
      toast.error('Type DELETE to confirm permanent account deletion.');
      return;
    }
    setDeleting(true);
    try {
      await deleteAccountAndSignOut();
      await refreshAuth();
      queryClient.clear();
      toast.success('Your account and all stored checks were deleted.');
      router.push('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete account.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-24 md:pb-12">
        <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          <header className="space-y-1.5">
            <h1 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
              Settings & privacy
            </h1>
            <p className="text-base text-muted-foreground">
              Manage your financial defaults, theme, cursor guide, and data ownership.
            </p>
          </header>

          {hasLegacyData && (
            <Banner
              variant="info"
              title="Older browser data found"
              action={
                <div className="flex gap-2">
                  {hasToken && (
                    <Button size="sm" onClick={handleImportLegacy} className="min-h-[36px] rounded-[10px]">
                      Import
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      clearLegacyLocalData();
                      setHasLegacyData(false);
                    }}
                    className="min-h-[36px] rounded-[10px] bg-card"
                  >
                    Discard
                  </Button>
                </div>
              }
            >
              This browser holds older un-synced `clar_*` items. Import them to your account or clear them.
            </Banner>
          )}

          {/* Appearance & Motion Preferences */}
          <section className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-5">
            <h2 className="text-lg font-semibold font-display text-foreground">Appearance</h2>

            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'System', icon: Monitor },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTheme(id)}
                  className={cn(
                    'flex items-center justify-center gap-2 min-h-[44px] rounded-[10px] border text-sm font-medium transition-colors',
                    mounted && theme === id
                      ? 'border-2 border-[var(--clarity)] bg-[var(--clarity)]/8 text-foreground'
                      : 'border-input bg-card text-foreground hover:border-foreground/50'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-border">
              <div className="space-y-0.5">
                <Label htmlFor="pause-cursor-toggle" className="text-sm font-medium cursor-pointer">
                  Subtle pointer ring
                </Label>
                <p className="text-xs text-muted-foreground">
                  Desktop mouse ring that hides on text inputs and honors reduced motion automatically.
                </p>
              </div>
              <Switch
                id="pause-cursor-toggle"
                checked={cursorEnabled}
                onCheckedChange={setCursorEnabled}
              />
            </div>
          </section>

          {/* Financial Numbers & Account Privacy */}
          {!mounted ? (
            <Skeleton variant="panel" className="h-72" />
          ) : !hasToken ? (
            <div className="rounded-[16px] border border-border bg-card p-6 space-y-4">
              <h2 className="text-lg font-semibold font-display text-foreground">
                Sign in to manage profile & data
              </h2>
              <p className="text-sm text-muted-foreground">
                Financial defaults, JSON account export, and deletion require a signed-in account.
              </p>
              <Button asChild className="min-h-[44px] rounded-[10px]">
                <Link href="/login?next=/settings">
                  <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                  Sign in
                </Link>
              </Button>
            </div>
          ) : profileQuery.isLoading ? (
            <Skeleton variant="panel" className="h-72" />
          ) : profileQuery.error ? (
            <ErrorState
              message="Could not load your profile."
              onRetry={() => profileQuery.refetch()}
            />
          ) : (
            <>
              <form
                onSubmit={handleSaveProfile}
                className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-5"
              >
                <h2 className="text-lg font-semibold font-display text-foreground">
                  Financial defaults & wording
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-income">Monthly take-home (₹)</Label>
                    <Input
                      id="set-income"
                      type="number"
                      min={0}
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-hourly">Hourly earnings (₹)</Label>
                    <Input
                      id="set-hourly"
                      type="number"
                      min={0}
                      value={hourlyEarnings}
                      onChange={(e) => setHourlyEarnings(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-disc">Flexible monthly budget (₹)</Label>
                    <Input
                      id="set-disc"
                      type="number"
                      min={0}
                      value={discretionaryBudget}
                      onChange={(e) => setDiscretionaryBudget(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-ess">Essential monthly bills (₹)</Label>
                    <Input
                      id="set-ess"
                      type="number"
                      min={0}
                      value={essentialExpenses}
                      onChange={(e) => setEssentialExpenses(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-daily">Typical spends per day</Label>
                    <Input
                      id="set-daily"
                      type="number"
                      min={0}
                      max={50}
                      value={spendsPerDay}
                      onChange={(e) => setSpendsPerDay(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-micro">Small spends this month (₹)</Label>
                    <Input
                      id="set-micro"
                      type="number"
                      min={0}
                      value={smallSpendTotal}
                      onChange={(e) => setSmallSpendTotal(e.target.value)}
                      className="h-11 rounded-[10px] tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-border">
                  <p className="text-sm font-medium text-foreground">Perspective wording</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {PERSONA_CHOICES.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => setSelectedPersona(choice.id)}
                        className={cn(
                          'rounded-[10px] border p-3 text-left transition-colors',
                          selectedPersona === choice.id
                            ? 'border-2 border-[var(--clarity)] bg-[var(--clarity)]/8'
                            : 'border-input bg-card hover:border-foreground/50'
                        )}
                      >
                        <p className="text-sm font-medium text-foreground">{choice.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{choice.line}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <Button type="submit" disabled={saving} className="min-h-[44px] rounded-[10px]">
                  <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                  {saving ? 'Saving...' : 'Save changes'}
                </Button>
              </form>

              {/* Privacy & Ownership */}
              <section className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-5">
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold font-display text-foreground">
                    Your data & privacy
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Download everything stored for your account as JSON, or permanently delete it.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={exporting}
                    onClick={handleExport}
                    className="min-h-[44px] rounded-[10px] bg-card"
                  >
                    <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                    {exporting ? 'Preparing JSON...' : 'Export my data (JSON)'}
                  </Button>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-[44px] rounded-[10px] text-destructive border-[var(--verdict-reflect-border)] hover:bg-[var(--verdict-reflect-bg)]"
                      >
                        <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                        Delete account & all data
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                          <ShieldAlert className="h-5 w-5 text-destructive" aria-hidden="true" />
                          Delete all CLAR data?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          This permanently deletes your profile, goals, check history, and saved practice scenarios. Type DELETE to confirm.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <Input
                        aria-label="Type DELETE to confirm"
                        value={deleteConfirm}
                        onChange={(e) => setDeleteConfirm(e.target.value)}
                        placeholder="DELETE"
                        className="h-11 rounded-[10px]"
                      />
                      <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setDeleteConfirm('')}>
                          Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                          onClick={(e) => {
                            e.preventDefault();
                            void handleDeleteAccount();
                          }}
                          disabled={deleting || deleteConfirm.trim().toUpperCase() !== 'DELETE'}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          {deleting ? 'Deleting...' : 'Delete permanently'}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </section>
            </>
          )}
        </div>
      </main>

      <BottomBar />
    </div>
  );
}
