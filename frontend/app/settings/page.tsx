'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { spring } from '@/lib/motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Copy,
  Download,
  LogIn,
  Monitor,
  Moon,
  Palette,
  Save,
  ShieldAlert,
  Sun,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { Banner } from '@/components/clar/banner';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { usePalette, type ClarPalette } from '@/components/providers';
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
import { APIError, getDiagnosticsBuffer, getToken, type Persona } from '@/lib/api/client';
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

const PALETTE_CHOICES: Array<{
  id: ClarPalette;
  label: string;
  note: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'indigo-night',
    label: 'Indigo Night',
    note: 'Warm indigo & slate gold (default)',
    swatches: ['#090D16', '#3B82F6', '#D97706'],
  },
  {
    id: 'ocean-ink',
    label: 'Ocean Ink',
    note: 'Teal depth & mineral cyan',
    swatches: ['#071318', '#0D9488', '#0284C7'],
  },
  {
    id: 'violet-dusk',
    label: 'Violet Dusk',
    note: 'Twilight violet & iris glow',
    swatches: ['#0E0B1A', '#7C3AED', '#C084FC'],
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const { palette, setPalette } = usePalette();
  const { setPersona } = usePersona();
  const { isSignedIn, cursorMode, setCursorMode, handleSessionExpired, refreshAuth } =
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
  const [copiedDiag, setCopiedDiag] = useState(false);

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

  const handleCopyDiagnostics = async () => {
    const payload = {
      route: '/settings',
      theme: mounted ? theme : 'unknown',
      palette,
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

  return (
    <PageShell
      title="Settings & privacy"
      subtitle="Manage your financial defaults, color theme, palette, cursor guide, and data ownership."
      width="max-w-[780px]"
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

      {/* Appearance & Palette Preferences */}
      <Reveal>
        <section className="raised rounded-[20px] p-5 sm:p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold font-display text-foreground">Appearance</h2>
            <p className="text-xs text-muted-foreground">
              Choose your light/dark mode and surface palette. Changes apply immediately.
            </p>
          </div>

          <LayoutGroup id="clar-theme-tabs">
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'System', icon: Monitor },
              ].map(({ id, label, icon: Icon }) => {
                const active = mounted && theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTheme(id)}
                    className={cn(
                      'relative flex items-center justify-center gap-2 min-h-[44px] rounded-[12px] border text-sm font-medium transition-colors',
                      active
                        ? 'border-2 border-[var(--brand)] text-foreground'
                        : 'border-[var(--control-border)] bg-card text-foreground hover:border-foreground/60'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={prefersReducedMotion ? undefined : 'clar-theme-pill'}
                        transition={spring.liquid}
                        className="absolute inset-0 rounded-[10px] bg-[var(--brand-50)]"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                    <span className="relative z-10">{label}</span>
                    {active && (
                      <Check className="relative z-10 h-3.5 w-3.5 text-[var(--brand-text)]" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </LayoutGroup>

          <div className="space-y-2.5 pt-2 border-t border-border">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[var(--clarity)]" aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">Color palette</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PALETTE_CHOICES.map((p) => {
                const active = palette === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPalette(p.id)}
                    className={cn(
                      'rounded-[12px] border p-3 text-left transition-colors space-y-2',
                      active
                        ? 'border-2 border-[var(--brand)] bg-[var(--brand-50)]'
                        : 'border-[var(--control-border)] bg-card hover:border-foreground/60'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                        {p.label}
                        {active && (
                          <Check className="h-3.5 w-3.5 text-[var(--brand-text)] shrink-0" aria-hidden="true" />
                        )}
                      </span>
                      <span className="flex items-center gap-1" aria-hidden="true">
                        {p.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-3.5 w-3.5 rounded-full border border-white/25"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.note}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-border">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">Pointer guide</p>
              <p className="text-xs text-muted-foreground">
                Default is Ring. Liquid adds a trailing droplet effect and falls back to Ring automatically if FPS drops below 50. Hides on inputs and honors reduced motion; native cursor stays visible.
              </p>
            </div>
            <LayoutGroup id="clar-cursor-tabs">
              <div
                role="radiogroup"
                aria-label="Pointer guide mode"
                className="grid grid-cols-3 gap-2"
              >
                {(
                  [
                    { id: 'off', label: 'Off' },
                    { id: 'ring', label: 'Ring' },
                    { id: 'liquid', label: 'Liquid' },
                  ] as const
                ).map((opt) => {
                  const selected = cursorMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setCursorMode(opt.id)}
                      className={cn(
                        'relative flex items-center justify-center gap-1.5 min-h-[42px] rounded-[12px] border text-sm font-medium transition-colors',
                        selected
                          ? 'border-2 border-[var(--brand)] text-foreground font-semibold'
                          : 'border-[var(--control-border)] bg-card text-foreground hover:border-foreground/60'
                      )}
                    >
                      {selected && (
                        <motion.span
                          layoutId={prefersReducedMotion ? undefined : 'clar-cursor-pill'}
                          transition={spring.liquid}
                          className="absolute inset-0 rounded-[10px] bg-[var(--brand-50)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                      {selected && (
                        <Check className="relative z-10 h-3.5 w-3.5 text-[var(--brand-text)]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>
        </section>
      </Reveal>

      {/* Financial Numbers & Account Privacy */}
      {!mounted ? (
        <Skeleton variant="panel" className="h-72" />
      ) : !hasToken ? (
        <div className="glass rounded-[20px] p-6 space-y-4">
          <h2 className="text-lg font-semibold font-display text-foreground">
            Sign in to manage profile & data
          </h2>
          <p className="text-sm text-muted-foreground">
            Financial defaults, JSON account export, and deletion require a signed-in account.
          </p>
          <Button asChild className="btn-primary min-h-[44px] rounded-[12px] px-5">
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
          <Reveal>
            <form
              onSubmit={handleSaveProfile}
              className="glass rounded-[20px] p-5 sm:p-6 space-y-5"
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
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">Wording style</p>
                  <p className="text-xs text-muted-foreground">
                    Changes framing and examples across CLAR. Rules and verdicts stay identical.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PERSONA_CHOICES.map((choice) => (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => setSelectedPersona(choice.id)}
                      className={cn(
                        'rounded-[12px] border p-3 text-left transition-colors',
                        selectedPersona === choice.id
                          ? 'border-2 border-[var(--brand)] bg-[var(--brand-50)]'
                          : 'border-[var(--control-border)] bg-card hover:border-foreground/60'
                      )}
                    >
                      <p className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
                        <span>{choice.label}</span>
                        {selectedPersona === choice.id && (
                          <Check className="h-3.5 w-3.5 text-[var(--brand-text)] shrink-0" aria-hidden="true" />
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">{choice.line}</p>
                    </button>
                  ))}
                </div>
              </div>

              <Button
                type="submit"
                disabled={saving}
                className="btn-primary min-h-[44px] rounded-[12px] px-5"
              >
                <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                {saving ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </Reveal>

          {/* Privacy & Ownership */}
          <Reveal>
            <section className="glass rounded-[20px] p-5 sm:p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold font-display text-foreground">
                  Your data & privacy
                </h2>
                <p className="text-sm text-muted-foreground">
                  Download everything stored for your account as JSON, copy non-identifying diagnostics, or permanently delete your account.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={exporting}
                  onClick={handleExport}
                  className="min-h-[44px] rounded-[12px] bg-card"
                >
                  <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                  {exporting ? 'Preparing JSON...' : 'Export my data (JSON)'}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyDiagnostics}
                  className="min-h-[44px] rounded-[12px] bg-card"
                >
                  {copiedDiag ? (
                    <Check className="mr-2 h-4 w-4 text-[var(--verdict-allow)]" aria-hidden="true" />
                  ) : (
                    <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {copiedDiag ? 'Diagnostics copied' : 'Copy diagnostics'}
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-[44px] rounded-[12px] text-[var(--reflect)] border-[var(--verdict-reflect-border)] hover:bg-[var(--verdict-reflect-bg)]"
                    >
                      <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                      Delete account & all data
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="flex items-center gap-2">
                        <ShieldAlert className="h-5 w-5 text-[var(--reflect)]" aria-hidden="true" />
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
          </Reveal>
        </>
      )}
    </PageShell>
  );
}
