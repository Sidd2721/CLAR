'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, LogIn, Pencil, Plus, Target, Trash2 } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  fetchGoals,
  fetchGoalImpact,
  removeGoal,
  saveGoalToApi,
  useSession,
} from '@/contexts/SessionContext';
import { APIError, getToken, type GoalResponse } from '@/lib/api/client';
import { formatDateShort, formatINR } from '@/lib/format';
import { DatePicker } from '@/components/clar/date-picker';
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

  if (!impactQuery.data) return null;
  const d = impactQuery.data;

  if (d.months_now == null) {
    return (
      <p className="text-xs text-muted-foreground">
        Add a monthly contribution above ₹0 to calculate goal timeline impact.
      </p>
    );
  }

  return (
    <p className="text-xs text-muted-foreground tabular-nums leading-relaxed">
      Current pace finishes in{' '}
      <span className="font-semibold text-foreground">{d.months_now} months</span>
      {d.months_if_all_funded_from_goal != null && d.decisions_considered > 0
        ? ` (or ${d.months_if_all_funded_from_goal} months if ${d.decisions_considered} evaluated spend${d.decisions_considered === 1 ? '' : 's'} came from savings).`
        : '.'}
    </p>
  );
}

export default function GoalsPage() {
  const queryClient = useQueryClient();
  const { isSignedIn, handleSessionExpired } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));

  const goalsQuery = useQuery({
    queryKey: ['goals'],
    queryFn: fetchGoals,
    enabled: hasToken,
    staleTime: 30_000,
  });

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalResponse | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formTarget, setFormTarget] = useState('');
  const [formSaved, setFormSaved] = useState('0');
  const [formMonthly, setFormMonthly] = useState('');
  const [formTargetDate, setFormTargetDate] = useState<string | null>(null);
  const [formActive, setFormActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreateSheet = () => {
    setEditingGoal(null);
    setFormTitle('');
    setFormTarget('');
    setFormSaved('0');
    setFormMonthly('5000');
    setFormTargetDate(null);
    setFormActive(true);
    setSheetOpen(true);
  };

  const openEditSheet = (goal: GoalResponse) => {
    setEditingGoal(goal);
    setFormTitle(goal.title);
    setFormTarget(String(goal.target_amount));
    setFormSaved(String(goal.saved_amount));
    setFormMonthly(String(goal.monthly_contribution));
    setFormTargetDate(goal.target_date ?? null);
    setFormActive(goal.is_active);
    setSheetOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(formTarget);
    const saved = Number(formSaved || '0');
    const monthly = Number(formMonthly || '0');
    if (!formTitle.trim() || !Number.isFinite(target) || target <= 0) {
      toast.error('Please enter a goal title and a target amount above ₹0.');
      return;
    }

    setSubmitting(true);
    try {
      await saveGoalToApi({
        id: editingGoal?.id,
        title: formTitle.trim(),
        target_amount: target,
        saved_amount: Number.isFinite(saved) && saved >= 0 ? saved : 0,
        monthly_contribution: Number.isFinite(monthly) && monthly >= 0 ? monthly : 0,
        is_active: formActive,
        target_date: formTargetDate,
      });
      await queryClient.invalidateQueries({ queryKey: ['goals'] });
      await queryClient.invalidateQueries({ queryKey: ['active-goal'] });
      await queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
      setSheetOpen(false);
      toast.success(editingGoal ? 'Goal updated.' : 'Goal created.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error(err instanceof Error ? err.message : 'Could not save goal.');
    } finally {
      setSubmitting(false);
    }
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
      await queryClient.invalidateQueries({ queryKey: ['goals'] });
      await queryClient.invalidateQueries({ queryKey: ['active-goal'] });
      await queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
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
      await queryClient.invalidateQueries({ queryKey: ['goals'] });
      await queryClient.invalidateQueries({ queryKey: ['active-goal'] });
      await queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
      toast.success(`Removed "${goal.title}".`);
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

  return (
    <PageShell
      title="Savings goals"
      subtitle="Only one goal is active at a time. Your active goal powers the timeline impact line inside every spending check."
      action={
        hasToken ? (
          <LiquidButton
            onClick={openCreateSheet}
            className="min-h-[44px] shrink-0 px-5"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add goal
          </LiquidButton>
        ) : undefined
      }
    >
      {!mounted ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton variant="panel" className="h-52" />
          <Skeleton variant="panel" className="h-52" />
        </div>
      ) : !hasToken ? (
        <SamplePreviewShell nextPath="/goals" ctaLabel="Sign in to track your goals">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass rounded-[20px] p-5 flex items-center gap-4">
              <CoinTower saved={42000} target={120000} />
              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-base font-semibold text-ink">
                    Emergency fund (Sample)
                  </p>
                  <Badge variant="secondary">Sample active</Badge>
                </div>
                <ProgressBar
                  value={42000}
                  max={120000}
                  ghostValue={6000}
                  valueLabel="₹42,000 of ₹1,20,000"
                  ghostLabel="Sample ₹6,000 spend shifts completion by +0.6 months."
                  tone="clarity"
                />
                <p className="text-xs text-ink-2 tabular-nums">
                  Sample pace: ₹10,000/month (~7.8 months left)
                </p>
              </div>
            </div>
            <div className="glass rounded-[20px] p-5 flex items-center gap-4">
              <CoinTower saved={18000} target={60000} />
              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-base font-semibold text-ink">
                    Laptop upgrade (Sample)
                  </p>
                  <Badge variant="outline">Sample paused</Badge>
                </div>
                <ProgressBar
                  value={18000}
                  max={60000}
                  valueLabel="₹18,000 of ₹60,000"
                  tone="clarity"
                />
                <p className="text-xs text-ink-2 tabular-nums">
                  Sample pace: ₹5,000/month (~8.4 months left)
                </p>
              </div>
            </div>
          </div>
        </SamplePreviewShell>
      ) : goalsQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton variant="panel" className="h-52" />
          <Skeleton variant="panel" className="h-52" />
        </div>
      ) : goalsQuery.error ? (
        <ErrorState
          message={
            goalsQuery.error instanceof Error
              ? goalsQuery.error.message
              : 'Could not load your goals.'
          }
          onRetry={() => goalsQuery.refetch()}
        />
      ) : goals.length === 0 ? (
        <EmptyState
          illustration="coins"
          title="No savings goals yet"
          description="Add a goal such as an emergency fund, trip, or laptop so CLAR can measure every spend against what matters to you."
          actionLabel="Add your first goal"
          onAction={openCreateSheet}
          icon={Target}
        />
      ) : (
        <Reveal>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {goals.map((goal) => (
              <section
                key={goal.id}
                aria-label={goal.title}
                className={[
                  'rounded-[20px] p-5 sm:p-6 space-y-4 flex flex-col justify-between transition-all',
                  goal.is_active
                    ? 'raised ring-1 ring-[var(--clarity)]/40'
                    : 'glass',
                ].join(' ')}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold font-display text-foreground">
                          {goal.title}
                        </h2>
                        {goal.is_active && (
                          <Badge
                            variant="outline"
                            className="border-[var(--clarity)]/45 bg-[var(--clarity)]/10 text-brand-text"
                          >
                            Active goal
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground inline-flex flex-wrap items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Created {formatDateShort(goal.created_at)}</span>
                        {goal.target_date && isValidISODate(goal.target_date) && (
                          <span className="text-foreground font-medium">
                            · Target {formatDateIN(goal.target_date)} (
                            {Math.max(0, daysBetweenIST(todayIST(), goal.target_date))} days left)
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Label htmlFor={`active-${goal.id}`} className="sr-only">
                        Active goal
                      </Label>
                      <Switch
                        id={`active-${goal.id}`}
                        disabled={busyId === goal.id}
                        checked={goal.is_active}
                        onCheckedChange={(checked) => handleToggleActive(goal, checked)}
                      />
                    </div>
                  </div>

                  <div className="flex items-end gap-4">
                    <Vessel
                      level={Math.min(
                        100,
                        Math.max(6, Math.round((goal.saved_amount / Math.max(goal.target_amount, 1)) * 100))
                      )}
                      hue={goal.is_active ? 'teal' : 'brand'}
                      label={goal.title}
                      valueText={`${Math.min(100, Math.round((goal.saved_amount / Math.max(goal.target_amount, 1)) * 100))}%`}
                      size="sm"
                      showLabel={false}
                    />
                    <div className="flex-1 min-w-0">
                      <ProgressBar
                        label="Saved toward target"
                        value={goal.saved_amount}
                        max={goal.target_amount}
                        valueLabel={`${formatINR(goal.saved_amount)} of ${formatINR(goal.target_amount)}`}
                        tone="clarity"
                      />
                    </div>
                    <CoinTower
                      saved={goal.saved_amount}
                      target={goal.target_amount}
                      max={8}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                    <span>Monthly contribution: {formatINR(goal.monthly_contribution)}</span>
                    <span>
                      Remaining: {formatINR(Math.max(0, goal.target_amount - goal.saved_amount))}
                    </span>
                  </div>

                  <div className="rounded-[12px] border border-border bg-card/70 p-3">
                    <GoalImpactReadout goalId={goal.id} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditSheet(goal)}
                    className="min-h-[38px] rounded-[10px] bg-card"
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  {confirmDeleteId === goal.id ? (
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--reflect-line)] bg-[var(--reflect-bg)] px-2 py-1">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === goal.id}
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void handleDelete(goal);
                        }}
                        className="h-8 rounded-lg bg-[var(--reflect)] text-white hover:opacity-90 text-xs px-2.5"
                      >
                        Confirm delete
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-8 rounded-lg text-xs px-2 text-ink"
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busyId === goal.id}
                      onClick={() => setConfirmDeleteId(goal.id)}
                      className="min-h-[38px] rounded-[10px] text-[var(--reflect)] hover:text-[var(--reflect)]"
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  )}
                </div>
              </section>
            ))}
          </div>
        </Reveal>
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="sm:max-w-md clar-scroll-contain">
          <SheetHeader>
            <SheetTitle>{editingGoal ? 'Edit goal' : 'Create savings goal'}</SheetTitle>
            <SheetDescription>
              Saved to your profile and factored into your next spending check.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSave} className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="sheet-goal-title">Goal title</Label>
              <Input
                id="sheet-goal-title"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Emergency Fund"
                className="h-11 rounded-[10px]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sheet-goal-target">Target amount (₹)</Label>
              <Input
                id="sheet-goal-target"
                type="number"
                min={1}
                required
                value={formTarget}
                onChange={(e) => setFormTarget(e.target.value)}
                placeholder="100000"
                className="h-11 rounded-[10px] tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sheet-goal-saved">Already saved (₹)</Label>
                <Input
                  id="sheet-goal-saved"
                  type="number"
                  min={0}
                  value={formSaved}
                  onChange={(e) => setFormSaved(e.target.value)}
                  className="h-11 rounded-[10px] tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sheet-goal-monthly">Saved each month (₹)</Label>
                <Input
                  id="sheet-goal-monthly"
                  type="number"
                  min={0}
                  value={formMonthly}
                  onChange={(e) => setFormMonthly(e.target.value)}
                  className="h-11 rounded-[10px] tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sheet-goal-target-date">Target date (optional)</Label>
              <DatePicker
                id="sheet-goal-target-date"
                label="Target date"
                value={formTargetDate}
                onChange={setFormTargetDate}
                min={todayIST()}
                clearable
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[10px] border border-border p-3">
              <Label htmlFor="sheet-goal-active" className="cursor-pointer">
                Set as active goal
              </Label>
              <Switch
                id="sheet-goal-active"
                checked={formActive}
                onCheckedChange={setFormActive}
              />
            </div>

            <SheetFooter className="pt-2">
              <Button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full min-h-[44px] rounded-[12px]"
              >
                {submitting ? 'Saving...' : editingGoal ? 'Update goal' : 'Save goal'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </PageShell>
  );
}
