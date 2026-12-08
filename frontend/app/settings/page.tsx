'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  LogIn,
  LogOut,
  Save,
  ShieldAlert,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { useClarTheme } from '@/components/providers';
import { ThemeDialControls } from '@/components/clar/theme-dial';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Banner } from '@/components/clar/banner';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { usePersona } from '@/contexts/PersonaContext';
import {
  clearLegacyLocalData,
  deleteAccountAndSignOut,
  downloadDecisionsCsv,
  downloadProfileExport,
  fetchUserProfile,
  inspectLegacyLocalData,
  saveGoalToApi,
  saveUserProfile,
  useSession,
} from '@/contexts/SessionContext';
import { APIError, getDiagnosticsBuffer, getToken, type Persona } from '@/lib/api/client';
import { spring, useFxConfig } from '@/lib/motion';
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
  const prefersReducedMotion = useReducedMotion();
  const { isOff } = useFxConfig();
  const { theme, resolvedMode, fx } = useClarTheme();
  const { setPersona } = usePersona();
  const { isSignedIn, user, signOut, handleSessionExpired, refreshAuth } = useSession();

  const personaGroupId = useId();
  const [mounted, setMounted] = useState(false);
  const [monthlyIncome, setMonthlyIncome] = useState('40000');
  const [hourlyEarnings, setHourlyEarnings] = useState('250');
  const [discretionaryBudget, setDiscretionaryBudget] = useState('15000');
  const [essentialExpenses, setEssentialExpenses] = useState('18000');
  const [spendsPerDay, setSpendsPerDay] = useState('2');
  const [smallSpendTotal, setSmallSpendTotal] = useState('1500');
  const [selectedPersona, setSelectedPersona] = useState<Persona>('aspirant');

  const [saving, setSaving] = useState(false);
  const [exportingJson, setExportingJson] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [hasLegacyData, setHasLegacyData] = useState(false);
  const [copiedDiag, setCopiedDiag] = useState(false);

  useEffect(() => {
    setMounted(true);
    document.title = 'Settings & privacy — CLAR';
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
      toast.error(err instanceof Error ? err.message : 'Could not save changes.');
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

  const handleExportJson = async () => {
    setExportingJson(true);
    try {
      await downloadProfileExport();
      toast.success('Exported your complete JSON data.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error('Could not export your JSON data.');
    } finally {
      setExportingJson(false);
    }
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      await downloadDecisionsCsv({});
      toast.success('Exported your check history CSV.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error('Could not export your CSV data.');
    } finally {
      setExportingCsv(false);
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
      setDeleteDialogOpen(false);
      setDeleteConfirm('');
      toast.success('Account and all stored checks deleted.');
      router.push('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete account.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyDiagnostics = async () => {
    const payload = {
      route: '/settings',
      theme,
      mode: resolvedMode,
      fx,
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
      events: getDiagnosticsBuffer(),
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedDiag(true);
      toast.success('Copied non-identifying diagnostics.');
      setTimeout(() => setCopiedDiag(false), 2500);
    } catch {
      toast.error('Clipboard access unavailable in this browser.');
    }
  };

  const handleSignOut = () => {
    signOut();
    queryClient.clear();
    toast.success('Signed out.');
    router.push('/login');
  };

  return (
    <PageShell
      title="Settings & privacy"
      subtitle="Manage your theme dial, effects tier, financial defaults, wording preference, and data ownership."
      width="max-w-[820px]"
    >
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
                className="min-h-[36px] rounded-[10px]"
              >
                Discard
              </Button>
            </div>
          }
        >
          This browser holds older un-synced `clar_*` items. Import them to your account or clear them.
        </Banner>
      )}

      {/* Signature Moment: Inline Palette Dial with circular liquid reveal */}
      <Reveal>
        <Card tier="raised" className="gborder">
          <CardHeader>
            <CardTitle className="text-lg">Appearance & liquid effects</CardTitle>
            <CardDescription>
              Switch between all five themes, light/dark/system mode, effects tiers, and liquid cursor.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ThemeDialControls idPrefix="settings-dial" />
          </CardContent>
        </Card>
      </Reveal>

      {/* Account, Financial Defaults & Privacy */}
      {!mounted ? (
        <Skeleton variant="panel" className="h-72" />
      ) : !hasToken ? (
        <Card tier="panel">
          <CardContent className="pt-2 space-y-4">
            <h2 className="text-lg font-semibold font-display text-[var(--ink)]">
              Sign in to manage account, defaults & data
            </h2>
            <p className="text-sm text-[var(--ink-2)]">
              Financial defaults, JSON/CSV exports, and account deletion require a signed-in account.
            </p>
            <LiquidButton asChild className="min-h-[44px] px-5">
              <Link href="/login?next=/settings">
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign in
              </Link>
            </LiquidButton>
          </CardContent>
        </Card>
      ) : profileQuery.isLoading ? (
        <Skeleton variant="panel" className="h-72" />
      ) : profileQuery.error ? (
        <ErrorState
          error={profileQuery.error}
          onRetry={() => profileQuery.refetch()}
        />
      ) : (
        <div className="space-y-6">
          {/* Account Info */}
          <Reveal>
            <Card tier="panel">
              <CardContent className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-50)] text-[var(--brand-text)] border border-[var(--brand-100)]"
                    aria-hidden="true"
                  >
                    <UserCheck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--ink)] truncate">
                      {user?.name || 'CLAR account'}
                    </p>
                    <p className="text-xs text-[var(--ink-2)] truncate">
                      {user?.email || 'Signed in'}
                    </p>
                  </div>
                </div>
                <LiquidButton
                  type="button"
                  liquidTone="surface"
                  size="sm"
                  onClick={handleSignOut}
                  className="shrink-0"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </LiquidButton>
              </CardContent>
            </Card>
          </Reveal>

          {/* Financial Defaults & Persona (presentation preference only) */}
          <Reveal>
            <Card tier="panel">
              <CardHeader>
                <CardTitle className="text-lg">Financial defaults & wording</CardTitle>
                <CardDescription>
                  Used as pre-filled defaults when you run a check.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveProfile} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="set-income">Monthly take-home (₹)</Label>
                      <Input
                        id="set-income"
                        type="number"
                        min={0}
                        value={monthlyIncome}
                        onChange={(e) => setMonthlyIncome(e.target.value)}
                        className="h-11 rounded-[10px] clar-num tabular-nums"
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
                        className="h-11 rounded-[10px] clar-num tabular-nums"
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
                        className="h-11 rounded-[10px] clar-num tabular-nums"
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
                        className="h-11 rounded-[10px] clar-num tabular-nums"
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
                        className="h-11 rounded-[10px] clar-num tabular-nums"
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
                        className="h-11 rounded-[10px] clar-num tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-[var(--hairline)]">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-[var(--ink)]">Wording style</p>
                      <p className="text-xs text-[var(--ink-2)]">
                        Presentation preference only. Rules, thresholds, and verdicts stay identical.
                      </p>
                    </div>
                    <LayoutGroup id={personaGroupId}>
                      <div
                        role="radiogroup"
                        aria-label="Wording style"
                        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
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
                                'relative rounded-[12px] border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                                active
                                  ? 'border-2 border-[var(--brand-btn)] text-[var(--ink)]'
                                  : 'border-[var(--input-border)] bg-[var(--panel)] hover:border-[var(--brand-text)]/60'
                              )}
                            >
                              {active && (
                                <motion.span
                                  layoutId={
                                    isOff || prefersReducedMotion
                                      ? undefined
                                      : `${personaGroupId}-pill`
                                  }
                                  transition={spring.liquid}
                                  className="absolute inset-0 rounded-[10px] bg-[var(--brand-50)]"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="relative z-10">
                                <p className="flex items-center justify-between gap-2 text-sm font-medium text-[var(--ink)]">
                                  <span>{choice.label}</span>
                                  {active && (
                                    <Check
                                      className="h-3.5 w-3.5 text-[var(--brand-text)] shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                </p>
                                <p className="text-xs text-[var(--ink-2)] mt-1 leading-relaxed">
                                  {choice.line}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </LayoutGroup>
                  </div>

                  <LiquidButton
                    type="submit"
                    loading={saving}
                    loadingLabel="Saving changes"
                    className="min-h-[44px] px-5"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Save changes
                  </LiquidButton>
                </form>
              </CardContent>
            </Card>
          </Reveal>

          {/* Privacy & Ownership */}
          <Reveal>
            <Card tier="panel">
              <CardHeader>
                <CardTitle className="text-lg">Your data & privacy</CardTitle>
                <CardDescription>
                  Export your account data as JSON, download your decision history as CSV, copy non-identifying diagnostics, or permanently delete your account.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3">
                <LiquidButton
                  type="button"
                  liquidTone="surface"
                  loading={exportingJson}
                  loadingLabel="Preparing JSON"
                  onClick={handleExportJson}
                  className="min-h-[44px]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Export my data (JSON)
                </LiquidButton>

                <LiquidButton
                  type="button"
                  liquidTone="surface"
                  loading={exportingCsv}
                  loadingLabel="Preparing CSV"
                  onClick={handleExportCsv}
                  className="min-h-[44px]"
                >
                  <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  Export history (CSV)
                </LiquidButton>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyDiagnostics}
                  className="min-h-[44px] rounded-[12px]"
                >
                  {copiedDiag ? (
                    <Check
                      className="mr-2 h-4 w-4 text-[var(--verdict-allow)]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {copiedDiag ? 'Copied diagnostics' : 'Copy diagnostics'}
                </Button>

                <Dialog
                  open={deleteDialogOpen}
                  onOpenChange={(next) => {
                    setDeleteDialogOpen(next);
                    if (!next) setDeleteConfirm('');
                  }}
                >
                  <DialogTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-[44px] rounded-[12px] text-[var(--verdict-reflect)] border-[var(--verdict-reflect-line)] hover:bg-[var(--verdict-reflect-tint)]"
                    >
                      <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                      Delete account & all data
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <ShieldAlert
                          className="h-5 w-5 text-[var(--verdict-reflect)]"
                          aria-hidden="true"
                        />
                        Delete all CLAR data
                      </DialogTitle>
                      <DialogDescription>
                        This permanently deletes your profile, goals, check history, and saved practice scenarios. Type DELETE to confirm.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-1">
                      <Label htmlFor="delete-account-confirm">
                        Confirmation text
                      </Label>
                      <Input
                        id="delete-account-confirm"
                        aria-label="Type DELETE to confirm"
                        value={deleteConfirm}
                        onChange={(e) => setDeleteConfirm(e.target.value)}
                        placeholder="DELETE"
                        className="h-11 rounded-[10px]"
                      />
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setDeleteConfirm('')}
                          className="min-h-[42px] rounded-[12px]"
                        >
                          Cancel
                        </Button>
                      </DialogClose>
                      <Button
                        type="button"
                        variant="destructive"
                        loading={deleting}
                        loadingLabel="Deleting account"
                        onClick={() => void handleDeleteAccount()}
                        disabled={deleting || deleteConfirm.trim().toUpperCase() !== 'DELETE'}
                        className="min-h-[42px]"
                      >
                        Delete permanently
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
          </Reveal>
        </div>
      )}
    </PageShell>
  );
}
