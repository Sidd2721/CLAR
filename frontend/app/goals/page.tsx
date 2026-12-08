'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Pencil, Plus, RefreshCw, SlidersHorizontal, Target, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { ProgressBar } from '@/components/clar/progress-bar';
import { CoinTower } from '@/components/clar/coin-tower';
import { Vessel } from '@/components/clar/vessel';
import { LiquidButton } from '@/components/clar/liquid-button';
import { SamplePreviewShell } from '@/components/clar/sample-preview';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { DatePicker } from '@/components/clar/date-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';

import {
  fetchGoals,
  fetchGoalImpact,
  removeGoal,
  saveGoalToApi,
  useSession,
} from '@/contexts/SessionContext';
import { APIError, getToken, type GoalResponse } from '@/lib/api/client';
import { formatDateShort, formatINR, formatNumberIN } from '@/lib/format';
import { daysBetweenIST, formatDateIN, isValidISODate, todayIST } from '@/lib/dates';

function GoalImpactReadout({ goalId }: { goalId: string }) {
  const impactQuery = useQuery({
    queryKey: ['goal-impact', goalId],
    queryFn: () => fetchGoalImpact(goalId),
    staleTime: 30_000,
  });

  if (impactQuery.isLoading) {
    return <Skeleton variant="line" className="h-4 w-56" />;
  }

  if (impactQuery.error) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-2)]">
        <span>Could not load timeline impact right now.</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void impactQuery.refetch()}
          className="h-7 px-2 text-xs"
        >
          <RefreshCw className="mr-1 h-3 w-3" aria-hidden="true" />
          Retry
        </Button>
      </div>
    );
  }

  if (!impactQuery.data) return null;
  const d = impactQuery.data;

  if (d.months_now == null) {
    return (
      <p className="text-xs text-[var(--ink-2)]">
        Add a monthly contribution above ₹0 to calculate goal timeline impact.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-[var(--ink-2)] clar-num tabular-nums leading-relaxed">
        Server timeline: finishes in{' '}
        <span className="font-semibold text-[var(--ink)]">{d.months_now} months</span>
        {d.months_if_all_funded_from_goal != null && d.decisions_considered > 0
          ? ` (or ${d.months_if_all_funded_from_goal} months if ${d.decisions_considered} recent non-essential spend${d.decisions_considered === 1 ? '' : 's'} came from savings).`
          : '.'}
      </p>
      <button
        type="button"
        onClick={() => void impactQuery.refetch()}
        disabled={impactQuery.isFetching}
        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--brand-text)] hover:underline disabled:opacity-50"
      >
        <RefreshCw
          className={`h-3 w-3 ${impactQuery.isFetching ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        Refresh impact
      </button>
    </div>
  );
}

interface GoalFormDialogProps {
  mode: 'create' | 'edit';
  goal?: GoalResponse;
  trigger: React.ReactNode;
  onSaved: () => Promise<void>;
  onAuthError: () => void;
}

function GoalFormDialog({
  mode,
  goal,
  trigger,
  onSaved,
  onAuthError,
}: GoalFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formTarget, setFormTarget] = useState('');
  const [formSaved, setFormSaved] = useState('0');
  const [formMonthly, setFormMonthly] = useState('5000');
  const [formTargetDate, setFormTargetDate] = useState<string | null>(null);
  const [formActive, setFormActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      if (mode === 'edit' && goal) {
        setFormTitle(goal.title);
        setFormTarget(String(goal.target_amount));
        setFormSaved(String(goal.saved_amount));
        setFormMonthly(String(goal.monthly_contribution));
        setFormTargetDate(goal.target_date ?? null);
        setFormActive(goal.is_active);
      } else {
        setFormTitle('');
        setFormTarget('');
        setFormSaved('0');
        setFormMonthly('5000');
        setFormTargetDate(null);
        setFormActive(true);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(formTarget);
    const saved = Number(formSaved || '0');
    const monthly = Number(formMonthly || '0');
    if (!formTitle.trim() || !Number.isFinite(target) || target <= 0) {
      toast.error('Enter a goal title and a target amount above ₹0.');
      return;
    }

    setSubmitting(true);
    try {
      await saveGoalToApi({
        id: mode === 'edit' ? goal?.id : undefined,
        title: formTitle.trim(),
        target_amount: target,
        saved_amount: Number.isFinite(saved) && saved >= 0 ? saved : 0,
        monthly_contribution: Number.isFinite(monthly) && monthly >= 0 ? monthly : 0,
        is_active: formActive,
        target_date: formTargetDate,
      });
      await onSaved();
      setOpen(false);
      toast.success(mode === 'edit' ? 'Goal updated.' : 'Goal created.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        onAuthError();
        return;
      }
      toast.error(err instanceof Error ? err.message : 'Could not save goal.');
    } finally {
      setSubmitting(false);
    }
  };

  const idPrefix = mode === 'edit' && goal ? `edit-${goal.id}` : 'create';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === 'edit' ? 'Edit goal' : 'Create savings goal'}</DialogTitle>
          <DialogDescription>
            Saved to your profile and factored into your next spending check.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-title`}>Goal title</Label>
            <Input
              id={`${idPrefix}-title`}
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Emergency fund"
              className="h-11 rounded-[10px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-target`}>Target amount (₹)</Label>
            <Input
              id={`${idPrefix}-target`}
              type="number"
              min={1}
              required
              value={formTarget}
              onChange={(e) => setFormTarget(e.target.value)}
              placeholder="100000"
              className="h-11 rounded-[10px] clar-num tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-saved`}>Already saved (₹)</Label>
              <Input
                id={`${idPrefix}-saved`}
                type="number"
                min={0}
                value={formSaved}
                onChange={(e) => setFormSaved(e.target.value)}
                className="h-11 rounded-[10px] clar-num tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-monthly`}>Saved each month (₹)</Label>
              <Input
                id={`${idPrefix}-monthly`}
                type="number"
                min={0}
                value={formMonthly}
                onChange={(e) => setFormMonthly(e.target.value)}
                className="h-11 rounded-[10px] clar-num tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-target-date`}>Target date (optional)</Label>
            <DatePicker
              id={`${idPrefix}-target-date`}
              label="Target date"
              value={formTargetDate}
              onChange={setFormTargetDate}
              min={todayIST()}
              clearable
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--panel)] p-3">
            <Label htmlFor={`${idPrefix}-active`} className="cursor-pointer">
              Set as active goal
            </Label>
            <Switch
              id={`${idPrefix}-active`}
              checked={formActive}
              onCheckedChange={setFormActive}
            />
          </div>

          <DialogFooter className="pt-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="min-h-[44px] rounded-[12px]">
                Cancel
              </Button>
            </DialogClose>
            <LiquidButton
              type="submit"
              loading={submitting}
              loadingLabel="Saving goal"
              className="min-h-[44px]"
            >
              {mode === 'edit' ? 'Update goal' : 'Save goal'}
            </LiquidButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteGoalDialog({
  goal,
  busy,
  onConfirm,
}: {
  goal: GoalResponse;
  busy: boolean;
  onConfirm: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          className="min-h-[38px] rounded-[10px] text-[var(--verdict-reflect)] hover:text-[var(--verdict-reflect)]"
        >
          <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Delete goal
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete goal</DialogTitle>
          <DialogDescription>
            Remove &ldquo;{goal.title}&rdquo; from your profile. Past spend checks in History stay intact.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="min-h-[42px] rounded-[12px]">
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            loading={busy}
            loadingLabel="Deleting goal"
            onClick={async () => {
              await onConfirm();
              setOpen(false);
            }}
            className="min-h-[42px]"
          >
            Delete goal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function GoalsPage() {
  const queryClient = useQueryClient();
  const { isSignedIn, handleSessionExpired } = useSession();
  const [mounted, setMounted] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exploreSpend, setExploreSpend] = useState<number>(6000);

  useEffect(() => {
    setMounted(true);
    document.title = 'Savings goals — CLAR';
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));

  const goalsQuery = useQuery({
    queryKey: ['goals'],
    queryFn: fetchGoals,
    enabled: hasToken,
    staleTime: 30_000,
  });

  useEffect(() => {
    const err = goalsQuery.error;
    if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
      handleSessionExpired();
    }
  }, [goalsQuery.error, handleSessionExpired]);

  const invalidateGoalCaches = async () => {
    await queryClient.invalidateQueries({ queryKey: ['goals'] });
    await queryClient.invalidateQueries({ queryKey: ['active-goal'] });
    await queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
    await queryClient.invalidateQueries({ queryKey: ['goal-impact'] });
  };

  const handleToggleActive = async (goal: GoalResponse, nextActive: boolean) => {
    setBusyId(goal.id);
    try {
      await saveGoalToApi({
        id: goal.id,
        title: goal.title,
        target_amount: goal.target_amount,
        saved_amount: goal.saved_amount,
        monthly_contribution: goal.monthly_contribution,
        is_active: nextActive,
      });
      await invalidateGoalCaches();
      toast.success(nextActive ? 'Goal set active.' : 'Goal paused.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error('Could not update goal status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (goal: GoalResponse) => {
    setBusyId(goal.id);
    try {
      await removeGoal(goal.id);
      await invalidateGoalCaches();
      toast.success(`Goal "${goal.title}" deleted.`);
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error('Could not delete goal.');
    } finally {
      setBusyId(null);
    }
  };

  const goals = goalsQuery.data ?? [];
  const activeGoal = goals.find((g) => g.is_active) ?? null;
  const otherGoals = activeGoal ? goals.filter((g) => g.id !== activeGoal.id) : goals;

  const activePct = activeGoal
    ? Math.min(
        100,
        Math.max(0, Math.round((activeGoal.saved_amount / Math.max(activeGoal.target_amount, 1)) * 100))
      )
    : 0;
  const maxExplore = activeGoal
    ? Math.max(10000, activeGoal.saved_amount, Math.round(activeGoal.target_amount * 0.5))
    : 20000;
  const clampedExplore = Math.min(exploreSpend, maxExplore);
  const projectedSaved = activeGoal
    ? Math.max(0, activeGoal.saved_amount - clampedExplore)
    : 0;
  const ghostPct = activeGoal
    ? Math.min(
        100,
        Math.max(0, Math.round((projectedSaved / Math.max(activeGoal.target_amount, 1)) * 100))
      )
    : 0;
  const illustrativeAddedMonths =
    activeGoal && activeGoal.monthly_contribution > 0 && clampedExplore > 0
      ? Math.round((clampedExplore / activeGoal.monthly_contribution) * 10) / 10
      : 0;

  return (
    <PageShell
      title="Savings goals"
      subtitle="Only one goal is active at a time. Your active goal powers the timeline impact line inside every spending check."
      action={
        hasToken ? (
          <GoalFormDialog
            mode="create"
            onSaved={invalidateGoalCaches}
            onAuthError={() => handleSessionExpired()}
            trigger={
              <LiquidButton className="min-h-[44px] shrink-0 px-5">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add goal
              </LiquidButton>
            }
          />
        ) : undefined
      }
    >
      {!mounted ? (
        <div className="space-y-6">
          <Skeleton variant="panel" className="h-72" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton variant="panel" className="h-52" />
            <Skeleton variant="panel" className="h-52" />
          </div>
        </div>
      ) : !hasToken ? (
        <SamplePreviewShell nextPath="/goals" ctaLabel="Sign in to track your goals">
          <div className="space-y-5">
            <Card tier="raised" className="gborder">
              <CardContent className="pt-2 flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="flex items-end gap-4 shrink-0">
                  <Vessel
                    level={35}
                    ghostLevel={30}
                    hue="brand"
                    label="Emergency fund (Sample)"
                    valueText="35%"
                    savedAmount={42000}
                    targetAmount={120000}
                    size="lg"
                    showLabel={false}
                  />
                  <CoinTower saved={42000} target={120000} max={8} />
                </div>
                <div className="flex-1 min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-lg font-semibold text-[var(--ink)]">
                      Emergency fund (Sample)
                    </p>
                    <Badge variant="brand">Example active</Badge>
                  </div>
                  <ProgressBar
                    value={42000}
                    max={120000}
                    ghostValue={6000}
                    valueLabel="₹42,000 of ₹1,20,000"
                    ghostLabel="Example ₹6,000 spend shifts completion by +0.6 months."
                    tone="clarity"
                  />
                  <p className="text-xs text-[var(--ink-2)] clar-num tabular-nums">
                    Example pace: ₹10,000/month (~7.8 months left)
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </SamplePreviewShell>
      ) : goalsQuery.isLoading ? (
        <div className="space-y-6">
          <Skeleton variant="panel" className="h-72" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton variant="panel" className="h-52" />
            <Skeleton variant="panel" className="h-52" />
          </div>
        </div>
      ) : goalsQuery.error ? (
        <ErrorState
          error={goalsQuery.error}
          onRetry={() => goalsQuery.refetch()}
        />
      ) : goals.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            illustration="coins"
            title="No savings goals yet"
            description="Add a goal such as an emergency fund, trip, or laptop so CLAR can measure every spend against what matters to you."
            icon={Target}
          />
          <div className="flex justify-center">
            <GoalFormDialog
              mode="create"
              onSaved={invalidateGoalCaches}
              onAuthError={() => handleSessionExpired()}
              trigger={
                <LiquidButton className="min-h-[44px] px-5">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add your first goal
                </LiquidButton>
              }
            />
          </div>
        </div>
      ) : (
        <Reveal className="space-y-8">
          {/* Note: if no active goal is set yet, show prompt + allow adding/activating */}
          {!activeGoal && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] px-4 py-3 text-sm text-[var(--ink-2)]">
              <span>No goal is currently active. Toggle any goal below to use it in spend checks.</span>
              <GoalFormDialog
                mode="create"
                onSaved={invalidateGoalCaches}
                onAuthError={() => handleSessionExpired()}
                trigger={
                  <LiquidButton size="sm" liquidTone="surface">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add active goal
                  </LiquidButton>
                }
              />
            </div>
          )}

          {/* Featured Large Vessel + Impact Explorer for the single active goal */}
          {activeGoal && (
            <section
              aria-label={`Active goal: ${activeGoal.title}`}
              className="raised gborder rounded-[20px] p-5 sm:p-7 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-semibold font-display text-[var(--ink)]">
                      {activeGoal.title}
                    </h2>
                    <Badge variant="brand">Active goal</Badge>
                  </div>
                  <p className="text-xs text-[var(--ink-2)] inline-flex flex-wrap items-center gap-1.5 clar-num tabular-nums">
                    <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Created {formatDateShort(activeGoal.created_at)}</span>
                    {activeGoal.target_date && isValidISODate(activeGoal.target_date) && (
                      <span className="text-[var(--ink)] font-medium">
                        · Target {formatDateIN(activeGoal.target_date)} (
                        {Math.max(0, daysBetweenIST(todayIST(), activeGoal.target_date))} days left)
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <Label htmlFor={`active-${activeGoal.id}`} className="text-xs text-[var(--ink-2)]">
                    Active
                  </Label>
                  <Switch
                    id={`active-${activeGoal.id}`}
                    disabled={busyId === activeGoal.id}
                    checked={activeGoal.is_active}
                    onCheckedChange={(checked) => handleToggleActive(activeGoal, checked)}
                  />
                </div>
              </div>

              {/* Clean 320px-safe responsive visual row: Vessel + CoinTower never overlap ProgressBar */}
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                <div className="flex items-end justify-center sm:justify-start gap-4 shrink-0">
                  <Vessel
                    level={activePct}
                    ghostLevel={clampedExplore > 0 ? ghostPct : undefined}
                    hue="brand"
                    label={activeGoal.title}
                    valueText={`${activePct}%`}
                    savedAmount={activeGoal.saved_amount}
                    targetAmount={activeGoal.target_amount}
                    size="lg"
                    showLabel={false}
                  />
                  <CoinTower
                    saved={activeGoal.saved_amount}
                    target={activeGoal.target_amount}
                    max={10}
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-4">
                  <ProgressBar
                    label="Saved toward target"
                    value={activeGoal.saved_amount}
                    max={activeGoal.target_amount}
                    valueLabel={`${formatINR(activeGoal.saved_amount)} of ${formatINR(activeGoal.target_amount)}`}
                    tone="clarity"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-2)] clar-num tabular-nums">
                    <span>
                      Monthly contribution: {formatINR(activeGoal.monthly_contribution)}
                    </span>
                    <span>
                      Remaining:{' '}
                      {formatINR(Math.max(0, activeGoal.target_amount - activeGoal.saved_amount))}
                    </span>
                  </div>

                  <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--panel)] p-3.5">
                    <GoalImpactReadout goalId={activeGoal.id} />
                  </div>
                </div>
              </div>

              {/* Impact Explorer with droplet Slider + numeric companion */}
              <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--sunken)]/60 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal
                      className="h-4 w-4 text-[var(--brand-text)]"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-[var(--ink)]">
                      Impact explorer (illustrative)
                    </h3>
                  </div>
                  <span className="text-xs text-[var(--ink-2)] clar-num tabular-nums">
                    Exploring {formatINR(clampedExplore)}
                  </span>
                </div>

                <Slider
                  aria-label="Hypothetical purchase amount to explore goal impact"
                  showNumericInput
                  numericInputLabel="Hypothetical spend amount in rupees"
                  min={0}
                  max={maxExplore}
                  step={500}
                  value={[clampedExplore]}
                  onValueChange={(next) => setExploreSpend(next[0] ?? 0)}
                />

                <p className="text-xs text-[var(--ink-2)] clar-num tabular-nums leading-relaxed">
                  {clampedExplore === 0
                    ? 'Move the slider to preview how funding a purchase from savings shifts the hatched zone on the vessel.'
                    : `Funding ${formatINR(clampedExplore)} from savings moves progress from ${activePct}% to ${ghostPct}% (${formatINR(projectedSaved)} remaining)${
                        illustrativeAddedMonths > 0
                          ? ` and adds ~${formatNumberIN(illustrativeAddedMonths, { maximumFractionDigits: 1 })} months at ${formatINR(activeGoal.monthly_contribution)}/month`
                          : ''
                      }. Does not change your saved goal.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--hairline)]">
                <GoalFormDialog
                  mode="edit"
                  goal={activeGoal}
                  onSaved={invalidateGoalCaches}
                  onAuthError={() => handleSessionExpired()}
                  trigger={
                    <LiquidButton liquidTone="surface" size="sm">
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit goal
                    </LiquidButton>
                  }
                />
                <DeleteGoalDialog
                  goal={activeGoal}
                  busy={busyId === activeGoal.id}
                  onConfirm={() => handleDelete(activeGoal)}
                />
              </div>
            </section>
          )}

          {/* Other goals list */}
          {otherGoals.length > 0 && (
            <section aria-label="Other goals" className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                {activeGoal ? 'Paused goals' : 'Your goals'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {otherGoals.map((goal) => {
                  const pct = Math.min(
                    100,
                    Math.max(0, Math.round((goal.saved_amount / Math.max(goal.target_amount, 1)) * 100))
                  );
                  return (
                    <Card key={goal.id} tier="panel" className="flex flex-col justify-between">
                      <CardContent className="pt-2 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <h3 className="text-lg font-semibold font-display text-[var(--ink)] truncate">
                              {goal.title}
                            </h3>
                            <p className="text-xs text-[var(--ink-2)] inline-flex flex-wrap items-center gap-1.5 clar-num tabular-nums">
                              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>Created {formatDateShort(goal.created_at)}</span>
                              {goal.target_date && isValidISODate(goal.target_date) && (
                                <span className="text-[var(--ink)] font-medium">
                                  · Target {formatDateIN(goal.target_date)}
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Label htmlFor={`active-${goal.id}`} className="sr-only">
                              Set {goal.title} active
                            </Label>
                            <Switch
                              id={`active-${goal.id}`}
                              disabled={busyId === goal.id}
                              checked={goal.is_active}
                              onCheckedChange={(checked) => handleToggleActive(goal, checked)}
                            />
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                          <div className="flex items-end gap-3 shrink-0">
                            <Vessel
                              level={pct}
                              hue="brand"
                              label={goal.title}
                              valueText={`${pct}%`}
                              savedAmount={goal.saved_amount}
                              targetAmount={goal.target_amount}
                              size="sm"
                              showLabel={false}
                            />
                            <CoinTower
                              saved={goal.saved_amount}
                              target={goal.target_amount}
                              max={8}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <ProgressBar
                              label="Saved toward target"
                              value={goal.saved_amount}
                              max={goal.target_amount}
                              valueLabel={`${formatINR(goal.saved_amount)} of ${formatINR(goal.target_amount)}`}
                              tone="clarity"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-2)] clar-num tabular-nums">
                          <span>Monthly: {formatINR(goal.monthly_contribution)}</span>
                          <span>
                            Remaining:{' '}
                            {formatINR(Math.max(0, goal.target_amount - goal.saved_amount))}
                          </span>
                        </div>

                        <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)]/50 p-3">
                          <GoalImpactReadout goalId={goal.id} />
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--hairline)]">
                          <GoalFormDialog
                            mode="edit"
                            goal={goal}
                            onSaved={invalidateGoalCaches}
                            onAuthError={() => handleSessionExpired()}
                            trigger={
                              <LiquidButton liquidTone="surface" size="sm">
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                Edit goal
                              </LiquidButton>
                            }
                          />
                          <DeleteGoalDialog
                            goal={goal}
                            busy={busyId === goal.id}
                            onConfirm={() => handleDelete(goal)}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          )}
        </Reveal>
      )}

    </PageShell>
  );
}
