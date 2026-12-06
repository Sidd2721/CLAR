'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Plus, LogIn, Pencil, Target } from 'lucide-react';
import { toast } from 'sonner';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { StatLine } from '@/components/clar/stat-line';
import { ChartFrame } from '@/components/clar/chart-frame';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { ProgressBar } from '@/components/clar/progress-bar';
import { SourceNote } from '@/components/clar/source-note';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import {
  fetchActiveGoal,
  fetchAlternatives,
  fetchBenchmarksStatus,
  fetchDecisionsWithAuth,
  fetchOverviewSummary,
  saveGoalToApi,
  useSession,
} from '@/contexts/SessionContext';
import { APIError, getToken, type Decision } from '@/lib/api/client';
import {
  CATEGORY_META,
  formatINR,
  formatPercent,
  formatRelative,
  VERDICT_META,
} from '@/lib/format';

export default function OverviewPage() {
  const queryClient = useQueryClient();
  const { handleSessionExpired } = useSession();
  const [mounted, setMounted] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalMonthly, setGoalMonthly] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasToken = mounted && Boolean(getToken());

  const summaryQuery = useQuery({
    queryKey: ['overview-summary'],
    queryFn: fetchOverviewSummary,
    enabled: hasToken,
    staleTime: 30_000,
  });

  const decisionsQuery = useQuery({
    queryKey: ['decisions'],
    queryFn: fetchDecisionsWithAuth,
    enabled: hasToken,
    staleTime: 30_000,
  });

  const goalQuery = useQuery({
    queryKey: ['active-goal'],
    queryFn: fetchActiveGoal,
    enabled: hasToken,
    staleTime: 30_000,
  });

  const benchmarksStatusQuery = useQuery({
    queryKey: ['benchmarks-status'],
    queryFn: fetchBenchmarksStatus,
    staleTime: 5 * 60_000,
  });

  const sampleAlternativesQuery = useQuery({
    queryKey: ['alternatives', 10000],
    queryFn: () => fetchAlternatives(10000),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    const err = summaryQuery.error || decisionsQuery.error || goalQuery.error;
    if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
      handleSessionExpired();
    }
  }, [summaryQuery.error, decisionsQuery.error, goalQuery.error, handleSessionExpired]);

  useEffect(() => {
    if (goalQuery.data) {
      setGoalTitle(goalQuery.data.title);
      setGoalTarget(String(goalQuery.data.target_amount));
      setGoalMonthly(String(goalQuery.data.monthly_contribution));
    }
  }, [goalQuery.data]);

  const decisions = useMemo(() => {
    if (summaryQuery.data?.recent_decisions?.length) {
      return summaryQuery.data.recent_decisions;
    }
    return decisionsQuery.data ?? [];
  }, [summaryQuery.data, decisionsQuery.data]);

  const allowCount =
    summaryQuery.data?.ALLOW ??
    decisions.filter((d) => d.decision === 'ALLOW').length;
  const warnCount =
    summaryQuery.data?.WARN ??
    decisions.filter((d) => d.decision === 'WARN').length;
  const reflectCount =
    summaryQuery.data?.REFLECT ??
    decisions.filter((d) => d.decision === 'REFLECT').length;

  const totalChecks =
    summaryQuery.data?.total_decisions ??
    (allowCount + warnCount + reflectCount || decisions.length);

  const pauseRate =
    totalChecks > 0 ? Math.round(((warnCount + reflectCount) / totalChecks) * 100) : 0;

  // Prefer Agent 1's extended /api/dashboard/summary totals when available; fallback to decisions list
  const totalCheckedAmount = useMemo(() => {
    if (typeof summaryQuery.data?.total_amount === 'number') {
      return summaryQuery.data.total_amount;
    }
    return decisions.reduce((acc, d) => acc + Number(d.amount || 0), 0);
  }, [summaryQuery.data?.total_amount, decisions]);

  const reportedPurchasedAmount = useMemo(() => {
    if (typeof summaryQuery.data?.purchased_amount === 'number') {
      return summaryQuery.data.purchased_amount;
    }
    return decisions
      .filter((d) => d.outcome === 'Purchased')
      .reduce((acc, d) => acc + Number(d.amount || 0), 0);
  }, [summaryQuery.data?.purchased_amount, decisions]);

  const reportedSkippedOrDelayedAmount = useMemo(() => {
    if (typeof summaryQuery.data?.skipped_or_delayed_amount === 'number') {
      return summaryQuery.data.skipped_or_delayed_amount;
    }
    return decisions
      .filter((d) => d.outcome === 'Skip' || d.outcome === 'Delayed')
      .reduce((acc, d) => acc + Number(d.amount || 0), 0);
  }, [summaryQuery.data?.skipped_or_delayed_amount, decisions]);

  const verdictChartData = useMemo(
    () => [
      {
        name: VERDICT_META.ALLOW.label,
        value: allowCount,
        color: 'var(--verdict-allow)',
      },
      {
        name: VERDICT_META.WARN.label,
        value: warnCount,
        color: 'var(--verdict-warn)',
      },
      {
        name: VERDICT_META.REFLECT.label,
        value: reflectCount,
        color: 'var(--verdict-reflect)',
      },
    ],
    [allowCount, warnCount, reflectCount]
  );

  const outcomeChartData = useMemo(
    () => [
      { name: 'Checked', amount: totalCheckedAmount },
      { name: 'Bought', amount: reportedPurchasedAmount },
      { name: 'Skipped / waited', amount: reportedSkippedOrDelayedAmount },
    ],
    [totalCheckedAmount, reportedPurchasedAmount, reportedSkippedOrDelayedAmount]
  );

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    const monthly = Number(goalMonthly);
    if (!goalTitle.trim() || !Number.isFinite(target) || target <= 0 || !Number.isFinite(monthly) || monthly <= 0) {
      toast.error('Enter a goal name, target amount, and monthly saving above Rs 0.');
      return;
    }
    setSavingGoal(true);
    try {
      const res = await saveGoalToApi({
        title: goalTitle.trim(),
        target_amount: target,
        monthly_contribution: monthly,
      });
      queryClient.setQueryData(['active-goal'], res.goal);
      setEditingGoal(false);
      toast.success('Goal saved');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
      } else {
        toast.error('Could not save goal. Try again.');
      }
    } finally {
      setSavingGoal(false);
    }
  };

  const isLoading = mounted && hasToken && (summaryQuery.isLoading || decisionsQuery.isLoading);
  const loadError = summaryQuery.error || decisionsQuery.error;
  const goldAlt = sampleAlternativesQuery.data?.gold;
  const fdAlt = sampleAlternativesQuery.data?.fd;
  const goldStatus = benchmarksStatusQuery.data?.sources?.gold;
  const fdStatus = benchmarksStatusQuery.data?.sources?.fd;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-24 md:pb-12">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
                Overview
              </h1>
              <p className="text-base text-muted-foreground">
                {!mounted || !hasToken
                  ? 'Your spending checks, active goal, and reference rates in one quiet view.'
                  : totalChecks === 0
                    ? 'No checks yet. Your first one takes about 20 seconds.'
                    : `You have run ${totalChecks} ${totalChecks === 1 ? 'check' : 'checks'} totaling ${formatINR(totalCheckedAmount)}, pausing on ${formatPercent(pauseRate)} of them.`}
              </p>
            </div>

            <Button
              asChild
              size="default"
              className="min-h-[44px] px-5 rounded-[10px] bg-primary text-primary-foreground shrink-0"
            >
              <Link href="/check">
                <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                Check a spend
              </Link>
            </Button>
          </header>

          {!mounted ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Skeleton variant="panel" className="h-28" />
              <Skeleton variant="panel" className="h-28" />
              <Skeleton variant="panel" className="h-28" />
              <Skeleton variant="panel" className="h-28" />
            </div>
          ) : !hasToken ? (
            <div className="rounded-[16px] border border-border bg-card p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-semibold font-display text-foreground">
                Sign in to see your overview
              </h2>
              <p className="text-sm text-muted-foreground max-w-lg">
                Your checked spends, active goals, and personal history belong to your account.
              </p>
              <Button asChild className="min-h-[44px] rounded-[10px]">
                <Link href="/login?next=/overview">
                  <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                  Sign in
                </Link>
              </Button>
            </div>
          ) : isLoading ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Skeleton variant="panel" className="h-28" />
                <Skeleton variant="panel" className="h-28" />
                <Skeleton variant="panel" className="h-28" />
                <Skeleton variant="panel" className="h-28" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Skeleton variant="panel" className="h-72" />
                <Skeleton variant="panel" className="h-72" />
              </div>
            </div>
          ) : loadError ? (
            <ErrorState
              message={
                loadError instanceof Error
                  ? loadError.message
                  : 'Could not load your overview right now. Try refreshing.'
              }
              onRetry={() => {
                summaryQuery.refetch();
                decisionsQuery.refetch();
              }}
            />
          ) : (
            <>
              {/* Four StatLines */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatLine label="Checks completed" value={totalChecks} />
                <StatLine label="Money checked" value={formatINR(totalCheckedAmount)} />
                <StatLine label="Reported bought" value={formatINR(reportedPurchasedAmount)} />
                <StatLine
                  label="Skipped or waited"
                  value={formatINR(reportedSkippedOrDelayedAmount)}
                  hint={`${formatPercent(pauseRate)} pause rate`}
                  tone="clarity"
                />
              </div>

              {totalChecks === 0 ? (
                <EmptyState
                  title="No checks yet. Your first one takes about 20 seconds."
                  description="Enter an amount and category before buying to see work-hour cost, goal impact, and plain reasons."
                  actionLabel="Check a spend"
                  actionHref="/check"
                />
              ) : (
                <>
                  {/* Two Charts */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <ChartFrame
                      title="How your checks ended up"
                      description="Counts across all verdicts in your account"
                      height={240}
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={verdictChartData}>
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                          <Tooltip
                            formatter={(val: number) => [val, 'Checks']}
                            contentStyle={{
                              borderRadius: '10px',
                              borderColor: 'var(--border)',
                              backgroundColor: 'var(--card)',
                              color: 'var(--foreground)',
                            }}
                          />
                          <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                            {verdictChartData.map((item) => (
                              <Cell key={item.name} fill={item.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartFrame>

                    <ChartFrame
                      title="What you checked vs what you did"
                      description="Amounts checked compared with outcomes you recorded"
                      height={240}
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={outcomeChartData}>
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip
                            formatter={(val: number) => [formatINR(val), 'Amount']}
                            contentStyle={{
                              borderRadius: '10px',
                              borderColor: 'var(--border)',
                              backgroundColor: 'var(--card)',
                              color: 'var(--foreground)',
                            }}
                          />
                          <Bar
                            dataKey="amount"
                            fill="var(--clarity-bright)"
                            radius={[6, 6, 0, 0]}
                            isAnimationActive={false}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartFrame>
                  </div>

                  {/* Recent 6 Decisions */}
                  <section
                    aria-label="Recent checks"
                    className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-lg font-semibold font-display text-foreground">
                        Recent checks
                      </h2>
                      <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="min-h-[40px] rounded-[10px] text-[var(--clarity)]"
                      >
                        <Link href="/history">See all</Link>
                      </Button>
                    </div>

                    <div className="divide-y divide-border">
                      {decisions.slice(0, 6).map((item) => {
                        const catLabel = CATEGORY_META[item.category]?.shortLabel ?? item.category;
                        return (
                          <div
                            key={item.id}
                            className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="space-y-0.5">
                              <p className="text-base font-semibold text-foreground tabular-nums">
                                {formatINR(Number(item.amount))}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {catLabel} · {formatRelative(item.created_at)}
                                {'outcome' in item && item.outcome ? ` · ${item.outcome}` : ''}
                              </p>
                            </div>
                            <VerdictBadge verdict={item.decision as Decision} size="sm" />
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </>
              )}

              {/* Goal Panel with In-Place Edit */}
              <section
                aria-label="Active savings goal"
                className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-[var(--clarity)]" aria-hidden="true" />
                    <h2 className="text-lg font-semibold font-display text-foreground">
                      Active savings goal
                    </h2>
                  </div>
                  {!editingGoal && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingGoal(true)}
                      className="min-h-[40px] rounded-[10px] bg-card"
                    >
                      <Pencil className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                      {goalQuery.data ? 'Edit goal' : 'Set a goal'}
                    </Button>
                  )}
                </div>

                {editingGoal ? (
                  <form
                    onSubmit={handleSaveGoal}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="goal-title" className="text-xs font-medium text-muted-foreground">
                        Goal name
                      </Label>
                      <Input
                        id="goal-title"
                        value={goalTitle}
                        onChange={(e) => setGoalTitle(e.target.value)}
                        placeholder="Laptop"
                        className="h-11 rounded-[10px]"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="goal-target" className="text-xs font-medium text-muted-foreground">
                        Target (Rs)
                      </Label>
                      <Input
                        id="goal-target"
                        type="number"
                        min={1}
                        value={goalTarget}
                        onChange={(e) => setGoalTarget(e.target.value)}
                        placeholder="60000"
                        className="h-11 rounded-[10px] tabular-nums"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="goal-monthly" className="text-xs font-medium text-muted-foreground">
                        Monthly saving (Rs)
                      </Label>
                      <Input
                        id="goal-monthly"
                        type="number"
                        min={1}
                        value={goalMonthly}
                        onChange={(e) => setGoalMonthly(e.target.value)}
                        placeholder="5000"
                        className="h-11 rounded-[10px] tabular-nums"
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        disabled={savingGoal}
                        className="flex-1 min-h-[44px] rounded-[10px]"
                      >
                        {savingGoal ? 'Saving...' : 'Save goal'}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setEditingGoal(false)}
                        className="min-h-[44px] rounded-[10px]"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : goalQuery.data ? (
                  <ProgressBar
                    label={goalQuery.data.title}
                    value={goalQuery.data.saved_amount ?? 0}
                    max={goalQuery.data.target_amount}
                    valueLabel={`${formatINR(goalQuery.data.saved_amount ?? 0)} of ${formatINR(goalQuery.data.target_amount)} · ${formatINR(goalQuery.data.monthly_contribution)}/month`}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No active goal set yet. Add one to see how each spend shifts your timeline.
                  </p>
                )}
              </section>
            </>
          )}

          {/* Today's Reference Rates strip */}
          <section
            aria-label="Today's reference rates"
            className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold font-display text-foreground">
              Today&apos;s reference rates
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-[12px] border border-border bg-background/60 p-4 space-y-2">
                <p className="text-sm font-medium text-foreground">24K gold spot</p>
                <p className="text-xl font-semibold font-display text-foreground tabular-nums">
                  {goldAlt?.price_per_gram_inr
                    ? `${formatINR(Number(goldAlt.price_per_gram_inr))} / g`
                    : 'Unavailable'}
                </p>
                <SourceNote
                  source={goldStatus?.source || goldAlt?.source || 'gold-api.com'}
                  sourceUrl={goldStatus?.source_url || goldAlt?.source_url}
                  fetchedAt={goldStatus?.fetched_at || goldAlt?.fetched_at}
                  cacheState={goldStatus?.cache_state || goldAlt?.cache_state || 'unavailable'}
                />
              </div>

              <div className="rounded-[12px] border border-border bg-background/60 p-4 space-y-2">
                <p className="text-sm font-medium text-foreground">1-year fixed deposit</p>
                <p className="text-xl font-semibold font-display text-foreground tabular-nums">
                  {fdAlt?.annual_rate_percent
                    ? `${fdAlt.annual_rate_percent}% p.a.`
                    : 'Reference rate pending'}
                </p>
                <SourceNote
                  source={
                    fdStatus?.source && fdStatus.source !== 'unverified'
                      ? fdStatus.source
                      : 'Indicative reference'
                  }
                  sourceUrl={fdStatus?.source_url || undefined}
                  fetchedAt={fdStatus?.fetched_at || fdAlt?.fetched_at}
                  cacheState={fdStatus?.cache_state || fdAlt?.cache_state || 'unavailable'}
                  note={fdStatus?.note || fdAlt?.note}
                />
              </div>
            </div>
          </section>
        </div>
      </main>

      <BottomBar />
    </div>
  );
}
