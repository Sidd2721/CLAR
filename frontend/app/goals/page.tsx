'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  LogIn,
  PauseCircle,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';

import { Navbar } from '@/components/clar/navbar';
import { ErrorDisplay } from '@/components/clar/error-display';
import { Badge } from '@/components/ui/badge';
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
import { Progress } from '@/components/ui/progress';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  API_BASE_URL,
  getDecisions,
  getToken,
  type Decision,
  type DecisionLogEntry,
} from '@/lib/api/client';
import { CATEGORY_LABELS } from '@/lib/utils/constants';
import {
  formatAmount,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatRelativeTime,
} from '@/lib/utils/formatters';
import { cn } from '@/lib/utils';

export interface GoalItem {
  id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  monthly_saving: number;
  target_date?: string | null;
  is_active: boolean;
  created_at?: string;
}

function normalizeGoal(raw: Record<string, unknown>): GoalItem {
  return {
    id: String(raw.id ?? ''),
    title: String(raw.title ?? 'Untitled Goal'),
    target_amount: Number(raw.target_amount ?? 0),
    current_amount: Number(raw.current_amount ?? raw.saved_amount ?? 0),
    monthly_saving: Number(raw.monthly_saving ?? 0),
    target_date: raw.target_date ? String(raw.target_date) : null,
    is_active: Boolean(raw.is_active),
    created_at: raw.created_at ? String(raw.created_at) : undefined,
  };
}

function VerdictChip({ decision }: { decision: Decision }) {
  if (decision === 'ALLOW') {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-[var(--verdict-allow-border)] bg-[var(--verdict-allow-bg)] text-[var(--verdict-allow)]"
      >
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        ALLOW
      </Badge>
    );
  }
  if (decision === 'WARN') {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-[var(--verdict-warn-border)] bg-[var(--verdict-warn-bg)] text-[var(--verdict-warn)]"
      >
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        WARN
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="gap-1 border-[var(--verdict-reflect-border)] bg-[var(--verdict-reflect-bg)] text-[var(--verdict-reflect)]"
    >
      <PauseCircle className="h-3 w-3" aria-hidden="true" />
      REFLECT
    </Badge>
  );
}

export default function GoalsPage() {
  const [mounted, setMounted] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [decisions, setDecisions] = useState<DecisionLogEntry[]>([]);

  // Sheet state for Create / Edit
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formTarget, setFormTarget] = useState('');
  const [formCurrent, setFormCurrent] = useState('0');
  const [formMonthly, setFormMonthly] = useState('');
  const [formTargetDate, setFormTargetDate] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyGoalId, setBusyGoalId] = useState<string | null>(null);

  const loadGoalsAndDecisions = useCallback(async () => {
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
      const [goalsRes, decisionsList] = await Promise.all([
        fetch(`${API_BASE_URL}/goals`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }),
        getDecisions().catch(() => [] as DecisionLogEntry[]),
      ]);

      if (goalsRes.status === 401 || goalsRes.status === 403) {
        setLoggedOut(true);
        return;
      }

      if (!goalsRes.ok) {
        throw new Error('Could not load your goals right now.');
      }

      const rawGoals = await goalsRes.json();
      const parsedGoals = Array.isArray(rawGoals)
        ? rawGoals.map((g) => normalizeGoal(g as Record<string, unknown>))
        : [];
      setGoals(parsedGoals);
      setDecisions(decisionsList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load your goals.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    loadGoalsAndDecisions();
  }, [loadGoalsAndDecisions]);

  const openCreateSheet = () => {
    setEditingGoal(null);
    setFormTitle('');
    setFormTarget('');
    setFormCurrent('0');
    setFormMonthly('');
    setFormTargetDate('');
    setFormActive(goals.length === 0);
    setFormError(null);
    setSheetOpen(true);
  };

  const openEditSheet = (goal: GoalItem) => {
    setEditingGoal(goal);
    setFormTitle(goal.title);
    setFormTarget(String(goal.target_amount));
    setFormCurrent(String(goal.current_amount));
    setFormMonthly(String(goal.monthly_saving));
    setFormTargetDate(
      goal.target_date ? goal.target_date.slice(0, 10) : ''
    );
    setFormActive(goal.is_active);
    setFormError(null);
    setSheetOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      return;
    }

    const title = formTitle.trim();
    const target = Number(formTarget);
    const current = Number(formCurrent || '0');
    const monthly = Number(formMonthly);

    if (!title) {
      setFormError('Please enter a goal name.');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setFormError('Target amount must be greater than zero.');
      return;
    }
    if (!Number.isFinite(current) || current < 0) {
      setFormError('Saved amount cannot be negative.');
      return;
    }
    if (!Number.isFinite(monthly) || monthly <= 0) {
      setFormError('Monthly saving must be greater than zero.');
      return;
    }

    const payload = {
      title,
      target_amount: target,
      current_amount: current,
      monthly_saving: monthly,
      target_date: formTargetDate || null,
      is_active: formActive,
    };

    setSubmitting(true);
    try {
      const url = editingGoal
        ? `${API_BASE_URL}/goals/${editingGoal.id}`
        : `${API_BASE_URL}/goals`;
      const method = editingGoal ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401 || res.status === 403) {
        setLoggedOut(true);
        setSheetOpen(false);
        return;
      }

      if (!res.ok) {
        throw new Error('Failed to save goal. Please try again.');
      }

      const saved = normalizeGoal(
        (await res.json()) as Record<string, unknown>
      );

      setGoals((prev) => {
        const nextList = editingGoal
          ? prev.map((g) => (g.id === saved.id ? saved : g))
          : [...prev, saved];

        if (saved.is_active) {
          return nextList.map((g) => ({
            ...g,
            is_active: g.id === saved.id,
          }));
        }
        return nextList;
      });
      setSheetOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save goal.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetActive = async (goal: GoalItem) => {
    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      return;
    }
    setBusyGoalId(goal.id);
    try {
      const res = await fetch(`${API_BASE_URL}/goals/${goal.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: true }),
      });

      if (res.ok) {
        setGoals((prev) =>
          prev.map((g) => ({
            ...g,
            is_active: g.id === goal.id,
          }))
        );
      }
    } finally {
      setBusyGoalId(null);
    }
  };

  const handleDeleteGoal = async (goal: GoalItem) => {
    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      return;
    }
    setBusyGoalId(goal.id);
    try {
      const res = await fetch(`${API_BASE_URL}/goals/${goal.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setGoals((prev) => prev.filter((g) => g.id !== goal.id));
      }
    } finally {
      setBusyGoalId(null);
    }
  };

  const activeGoal = useMemo(
    () => goals.find((g) => g.is_active) ?? goals[0] ?? null,
    [goals]
  );

  const delayingChecks = useMemo(() => {
    if (!activeGoal) return [];
    const sizeThreshold = Math.max(
      500,
      Math.round(activeGoal.monthly_saving * 0.25)
    );
    return decisions
      .filter(
        (d) =>
          d.amount >= sizeThreshold ||
          d.decision === 'REFLECT' ||
          d.decision === 'WARN'
      )
      .slice(0, 5);
  }, [activeGoal, decisions]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Savings Goals
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Keep one active goal in focus so every spend check weighs what it could delay.
              </p>
            </div>
            {!loggedOut && (
              <Button onClick={openCreateSheet} className="gap-2 self-start sm:self-auto">
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Goal
              </Button>
            )}
          </div>

          {!mounted || loading ? (
            <div className="space-y-4">
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
            </div>
          ) : loggedOut ? (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Sign in to manage Goals</CardTitle>
                <CardDescription>
                  Your savings goals are scoped to your authenticated account.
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
            <ErrorDisplay message={error} onRetry={loadGoalsAndDecisions} />
          ) : (
            <>
              {goals.length === 0 ? (
                <Card className="border border-dashed border-border">
                  <CardContent className="py-12 text-center space-y-3">
                    <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                      <Target className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
                    </div>
                    <h2 className="text-lg font-semibold">No goals yet</h2>
                    <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                      Add a savings goal so CLAR can show how a purchase affects your timeline.
                    </p>
                    <Button onClick={openCreateSheet} className="gap-2 mt-2">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Create your first goal
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {goals.map((goal) => {
                    const remaining = Math.max(
                      0,
                      goal.target_amount - goal.current_amount
                    );
                    const pct =
                      goal.target_amount > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (goal.current_amount / goal.target_amount) * 100
                            )
                          )
                        : 0;
                    const months =
                      goal.monthly_saving > 0 && remaining > 0
                        ? Math.ceil(remaining / goal.monthly_saving)
                        : 0;

                    return (
                      <Card
                        key={goal.id}
                        className={cn(
                          'border shadow-sm transition-colors',
                          goal.is_active
                            ? 'border-accent/60 bg-card'
                            : 'border-border bg-card'
                        )}
                      >
                        <CardHeader className="pb-3">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <CardTitle className="text-lg">
                                  {goal.title}
                                </CardTitle>
                                {goal.is_active && (
                                  <Badge className="bg-accent text-accent-foreground gap-1">
                                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                                    Active Goal
                                  </Badge>
                                )}
                              </div>
                              <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                  {remaining === 0
                                    ? 'Target reached'
                                    : months > 0
                                    ? `About ${months} month${
                                        months === 1 ? '' : 's'
                                      } at Rs ${formatAmount(
                                        goal.monthly_saving
                                      )} a month`
                                    : `Monthly saving Rs ${formatAmount(
                                        goal.monthly_saving
                                      )}`}
                                </span>
                                {goal.target_date && (
                                  <span className="inline-flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                    Target: {formatDate(goal.target_date)}
                                  </span>
                                )}
                              </CardDescription>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              {!goal.is_active && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={busyGoalId === goal.id}
                                  onClick={() => handleSetActive(goal)}
                                >
                                  Set Active
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditSheet(goal)}
                                className="gap-1.5"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                disabled={busyGoalId === goal.id}
                                onClick={() => handleDeleteGoal(goal)}
                                aria-label={`Delete ${goal.title}`}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent className="space-y-2">
                          <div className="flex items-center justify-between text-xs sm:text-sm">
                            <span className="font-mono font-medium">
                              {formatCurrency(goal.current_amount)} saved
                            </span>
                            <span className="text-muted-foreground font-mono">
                              of {formatCurrency(goal.target_amount)} ({pct}%)
                            </span>
                          </div>
                          <Progress
                            value={pct}
                            aria-label={`${goal.title} progress ${pct}%`}
                          />
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Recent checks that could delay this goal */}
              {activeGoal && (
                <Card className="border border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Recent checks that could delay this goal
                    </CardTitle>
                    <CardDescription>
                      Recent spending checks of meaningful size compared to your{' '}
                      <span className="font-medium text-foreground">
                        {activeGoal.title}
                      </span>{' '}
                      monthly saving ({formatCurrency(activeGoal.monthly_saving)}/mo).
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {delayingChecks.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-4 text-center">
                        No recent checks of this size. Keep checking before you spend.
                      </p>
                    ) : (
                      <div className="divide-y divide-border">
                        {delayingChecks.map((item) => {
                          const delayDays =
                            activeGoal.monthly_saving > 0
                              ? Math.max(
                                  1,
                                  Math.round(
                                    (item.amount / activeGoal.monthly_saving) *
                                      30
                                  )
                                )
                              : null;

                          return (
                            <div
                              key={item.id}
                              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono font-semibold text-sm">
                                    {formatCurrency(item.amount)}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {CATEGORY_LABELS[item.category] ??
                                      item.category}
                                  </span>
                                  <VerdictChip decision={item.decision} />
                                </div>
                                <p
                                  className="text-xs text-muted-foreground"
                                  title={formatDateTime(item.created_at)}
                                >
                                  {formatRelativeTime(item.created_at)}
                                </p>
                              </div>
                              {delayDays !== null && (
                                <span className="text-xs font-medium text-muted-foreground">
                                  ~{delayDays} day{delayDays === 1 ? '' : 's'} of goal saving
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </main>

      {/* Create / Edit Goal Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              {editingGoal ? 'Edit Goal' : 'Create Goal'}
            </SheetTitle>
            <SheetDescription>
              {editingGoal
                ? 'Update your target, saved progress, or monthly contribution.'
                : 'Set a clear target so CLAR can weigh purchases against your timeline.'}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSaveGoal} className="space-y-4 px-4 py-2">
            {formError && (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {formError}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="goal-sheet-title">Goal name</Label>
              <Input
                id="goal-sheet-title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. Emergency Fund or Laptop"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal-sheet-target">Target amount (₹)</Label>
              <Input
                id="goal-sheet-target"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={formTarget}
                onChange={(e) => setFormTarget(e.target.value)}
                placeholder="60000"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal-sheet-current">Saved so far (₹)</Label>
              <Input
                id="goal-sheet-current"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={formCurrent}
                onChange={(e) => setFormCurrent(e.target.value)}
                placeholder="20000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal-sheet-monthly">Monthly saving (₹)</Label>
              <Input
                id="goal-sheet-monthly"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={formMonthly}
                onChange={(e) => setFormMonthly(e.target.value)}
                placeholder="5000"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal-sheet-date">Target date (optional)</Label>
              <Input
                id="goal-sheet-date"
                type="date"
                value={formTargetDate}
                onChange={(e) => setFormTargetDate(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <Label htmlFor="goal-sheet-active" className="cursor-pointer">
                Set as active goal
              </Label>
              <Switch
                id="goal-sheet-active"
                checked={formActive}
                onCheckedChange={setFormActive}
              />
            </div>

            <SheetFooter className="px-0 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSheetOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? 'Saving...'
                  : editingGoal
                  ? 'Save Changes'
                  : 'Create Goal'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
