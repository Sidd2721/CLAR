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
import { ChartFrame, ClarHatchDefs } from '@/components/clar/chart-frame';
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
  fetchBenchmarkSources,
  fetchOverviewSummary,
  fetchRecentDecisions,
  formatOutcomeLabel,
  saveGoalToApi,
  useSession,
} from '@/contexts/SessionContext';
import { APIError, getToken, type Category, type Decision } from '@/lib/api/client';
import {
  CATEGORY_META,
  formatINR,
  formatNumberIN,
  formatPercent,
  formatRelative,
  VERDICT_META,
} from '@/lib/format';

export default function OverviewPage() {
  const queryClient = useQueryClient();
  const { isSignedIn, handleSessionExpired } = useSession();
  const [mounted, setMounted] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('0');
  const [goalMonthly, setGoalMonthly] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));

  const summaryQuery = useQuery({
    queryKey: ['overview-summary'],
    queryFn: fetchOverviewSummary,
    enabled: hasToken,
    staleTime: 30_000,
  });

  const recentQuery = useQuery({
    queryKey: ['decisions', 'recent', 6],
    queryFn: () => fetchRecentDecisions(6),
    enabled: hasToken,
    staleTime: 30_000,
  });

  const goalQuery = useQuery({
    queryKey: ['active-goal'],
    queryFn: fetchActiveGoal,
    enabled: hasToken,
    staleTime: 30_000,
  });

  const sourcesQuery = useQuery({
    queryKey: ['benchmarks-sources'],
    queryFn: fetchBenchmarkSources,
    staleTime: 5 * 60_000,
  });

  const sampleAlternativesQuery = useQuery({
    queryKey: ['alternatives', 10000],
    queryFn: () => fetchAlternatives(10000),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    const err = summaryQuery.error || recentQuery.error || goalQuery.error;
    if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
      handleSessionExpired();
    }
  }, [summaryQuery.error, recentQuery.error, goalQuery.error, handleSessionExpired]);

  useEffect(() => {
    if (goalQuery.data) {
      setGoalTitle(goalQuery.data.title);
      setGoalTarget(String(goalQuery.data.target_amount));
      setGoalSaved(String(goalQuery.data.saved_amount ?? 0));
      setGoalMonthly(String(goalQuery.data.monthly_contribution));
    }
  }, [goalQuery.data]);

  const summary = summaryQuery.data;
  const recentDecisions = recentQuery.data ?? [];

  const allowCount = summary?.ALLOW ?? 0;
  const warnCount = summary?.WARN ?? 0;
  const reflectCount = summary?.REFLECT ?? 0;
  const totalChecks = summary?.total_decisions ?? summary?.total ?? 0;
  const pauseRatePct =
    summary && typeof summary.pause_rate === 'number'
      ? Math.round(summary.pause_rate * 100)
      : totalChecks > 0
        ? Math.round(((warnCount + reflectCount) / totalChecks) * 100)
        : 0;

  const totalCheckedAmount = summary?.evaluated_amount ?? 0;
  const pausedOrDelayedCount = (summary?.skipped ?? 0) + (summary?.delayed ?? 0);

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
      { name: 'Total checks', count: totalChecks },
      { name: 'Paused / warned', count: summary?.pause_count ?? 0 },
      { name: 'Skipped / delayed', count: pausedOrDelayedCount },
    ],
    [totalChecks, summary?.pause_count, pausedOrDelayedCount]
  );

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    const saved = Number(goalSaved || '0');
    const monthly = Number(goalMonthly);
    if (!goalTitle.trim() || !Number.isFinite(target) || target <= 0) {
      toast.error('Enter a goal name and a target amount above ₹0.');
      return;
    }

    setSavingGoal(true);
    try {
      const res = await saveGoalToApi({
        id: goalQuery.data?.id,
        title: goalTitle.trim(),
        target_amount: target,
        saved_amount: Number.isFinite(saved) && saved >= 0 ? saved : 0,
        monthly_contribution: Number.isFinite(monthly) && monthly >= 0 ? monthly : 0,
        is_active: true,
      });
      queryClient.setQueryData(['active-goal'], res.goal);
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
      setEditingGoal(false);
      toast.success('Goal saved.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error(err instanceof Error ? err.message : 'Could not save goal.');
    } finally {
      setSavingGoal(false);
    }
  };

  const activeGoal = goalQuery.data;
  const goldRef = sampleAlternativesQuery.data?.gold;
  const fdRef = sampleAlternativesQuery.data?.fd;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-24 md:pb-12">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
                Your overview
              </h1>
              <p className="text-base text-muted-foreground">
                Every check evaluated with the same five deterministic rules, plus your goal progress.
              </p>
            </div>

            <Button asChild size="lg" className="min-h-[44px] rounded-[10px] shrink-0">
              <Link href="/check">
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Check a spend
              </Link>
            </Button>
          </header>

          {!mounted ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Skeleton variant="stat" />
                <Skeleton variant="stat" />
                <Skeleton variant="stat" />
                <Skeleton variant="stat" />
              </div>
              <Skeleton variant="panel" className="h-64" />
            </div>
          ) : !hasToken ? (
            <div className="rounded-[16px] border border-border bg-card p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-semibold font-display text-foreground">
                Sign in to view your overview
              </h2>
              <p className="text-sm text-muted-foreground max-w-lg">
                Your summary, goal timeline, and checked spends stay tied to your account.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="min-h-[44px] rounded-[10px]">
                  <Link href="/login?next=/overview">
                    <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                    Sign in
                  </Link>
                </Button>
                <Button asChild variant="outline" className="min-h-[44px] rounded-[10px] bg-card">
                  <Link href="/sandbox">Try practice mode</Link>
                </Button>
              </div>
            </div>
          ) : summaryQuery.isLoading ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Skeleton variant="stat" />
                <Skeleton variant="stat" />
                <Skeleton variant="stat" />
                <Skeleton variant="stat" />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Skeleton variant="panel" className="h-72" />
                <Skeleton variant="panel" className="h-72" />
              </div>
            </div>
          ) : summaryQuery.error ? (
            <ErrorState
              message={
                summaryQuery.error instanceof Error
                  ? summaryQuery.error.message
                  : 'Could not load your overview right now. Try again.'
              }
              onRetry={() => summaryQuery.refetch()}
            />
          ) : (
            <div className="space-y-8">
              {/* Row 1: 4 Stats */}
              <section
                aria-label="Key totals"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
              >
                <StatLine label="Checks run" value={totalChecks} />
                <StatLine
                  label="Pause rate"
                  value={formatPercent(pauseRatePct)}
                  tone="clarity"
                  hint="Think twice + Pause and reconsider"
                />
                <StatLine label="Total checked" value={formatINR(totalCheckedAmount)} />
                <StatLine
                  label="Skipped or waited"
                  value={pausedOrDelayedCount}
                  tone="allow"
                  hint={`${summary?.skipped ?? 0} skipped · ${summary?.delayed ?? 0} delayed`}
                />
              </section>

              {totalChecks === 0 ? (
                <EmptyState
                  title="Run your first spend check"
                  description="Once you check a purchase, this overview fills with your verdict mix, goal delay, and saved outcomes."
                  actionLabel="Check a spend"
                  actionHref="/check"
                />
              ) : (
                /* Row 2: Two Charts (zero donut) */
                <section
                  aria-label="Check summaries"
                  className="grid grid-cols-1 lg:grid-cols-2 gap-5"
                >
                  <ChartFrame
                    title="Checks by verdict"
                    description="Totals across all checks on your account."
                    accessibleSummary={`Looks fine: ${allowCount}, Think twice: ${warnCount}, Pause and reconsider: ${reflectCount}.`}
                    isEmpty={totalChecks === 0}
                    height={230}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={verdictChartData}
                        margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                      >
                        <ClarHatchDefs />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: 'var(--ink-muted)', fontSize: 12 }}
                          axisLine={{ stroke: 'var(--line)' }}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fill: 'var(--ink-muted)', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                          width={32}
                        />
                        <Tooltip
                          cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                          contentStyle={{
                            backgroundColor: 'var(--card)',
                            border: '1px solid var(--border)',
                            borderRadius: '10px',
                            color: 'var(--foreground)',
                            fontSize: '13px',
                          }}
                        />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56} isAnimationActive={false}>
                          {verdictChartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartFrame>

                  <ChartFrame
                    title="Pause discipline"
                    description="Total checks compared against paused prompts and skipped or delayed spends."
                    accessibleSummary={`Total checks: ${totalChecks}, Paused or warned: ${summary?.pause_count ?? 0}, Skipped or delayed: ${pausedOrDelayedCount}.`}
                    isEmpty={totalChecks === 0}
                    height={230}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={outcomeChartData}
                        margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                      >
                        <XAxis
                          dataKey="name"
                          tick={{ fill: 'var(--ink-muted)', fontSize: 12 }}
                          axisLine={{ stroke: 'var(--line)' }}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fill: 'var(--ink-muted)', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                          width={36}
                        />
                        <Tooltip
                          cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                          contentStyle={{
                            backgroundColor: 'var(--card)',
                            border: '1px solid var(--border)',
                            borderRadius: '10px',
                            color: 'var(--foreground)',
                            fontSize: '13px',
                          }}
                        />
                        <Bar
                          dataKey="count"
                          fill="var(--clarity-bright)"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={56}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartFrame>
                </section>
              )}

              {/* Row 3: Goal + Recent Checks */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Active Goal Card */}
                <div className="lg:col-span-5 rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-[var(--clarity)]" aria-hidden="true" />
                      <h2 className="text-lg font-semibold font-display text-foreground">
                        Active savings goal
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingGoal((prev) => !prev)}
                        className="min-h-[36px] rounded-[10px]"
                      >
                        <Pencil className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                        {editingGoal ? 'Cancel' : activeGoal ? 'Edit' : 'Set goal'}
                      </Button>
                    </div>
                  </div>

                  {editingGoal ? (
                    <form onSubmit={handleSaveGoal} className="space-y-3">
                      <div className="space-y-1">
                        <Label htmlFor="goal-title" className="text-xs text-muted-foreground">
                          Goal name
                        </Label>
                        <Input
                          id="goal-title"
                          value={goalTitle}
                          onChange={(e) => setGoalTitle(e.target.value)}
                          placeholder="Emergency fund"
                          className="h-10 rounded-[10px]"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="space-y-1">
                          <Label htmlFor="goal-target" className="text-xs text-muted-foreground">
                            Target (₹)
                          </Label>
                          <Input
                            id="goal-target"
                            type="number"
                            min={1}
                            value={goalTarget}
                            onChange={(e) => setGoalTarget(e.target.value)}
                            placeholder="100000"
                            className="h-10 rounded-[10px] tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="goal-saved" className="text-xs text-muted-foreground">
                            Saved (₹)
                          </Label>
                          <Input
                            id="goal-saved"
                            type="number"
                            min={0}
                            value={goalSaved}
                            onChange={(e) => setGoalSaved(e.target.value)}
                            placeholder="25000"
                            className="h-10 rounded-[10px] tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="goal-monthly" className="text-xs text-muted-foreground">
                            Monthly (₹)
                          </Label>
                          <Input
                            id="goal-monthly"
                            type="number"
                            min={0}
                            value={goalMonthly}
                            onChange={(e) => setGoalMonthly(e.target.value)}
                            placeholder="5000"
                            className="h-10 rounded-[10px] tabular-nums"
                          />
                        </div>
                      </div>
                      <Button
                        type="submit"
                        disabled={savingGoal}
                        className="w-full min-h-[40px] rounded-[10px]"
                      >
                        {savingGoal ? 'Saving...' : 'Save goal'}
                      </Button>
                    </form>
                  ) : activeGoal ? (
                    <div className="space-y-3">
                      <ProgressBar
                        label={activeGoal.title}
                        value={activeGoal.saved_amount ?? 0}
                        max={activeGoal.target_amount}
                        valueLabel={`${formatINR(activeGoal.saved_amount ?? 0)} / ${formatINR(activeGoal.target_amount)}`}
                      />
                      <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                        <span>
                          Saving {formatINR(activeGoal.monthly_contribution)} each month
                        </span>
                        <Link
                          href="/goals"
                          className="text-[var(--clarity)] font-medium hover:underline"
                        >
                          Manage goals →
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No goal saved yet. Add a target and monthly amount so every check shows
                      how much a purchase shifts your finish line.
                    </p>
                  )}
                </div>

                {/* Recent 6 checks */}
                <div className="lg:col-span-7 rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold font-display text-foreground">
                      Recent checks
                    </h2>
                    <Link
                      href="/history"
                      className="text-xs font-medium text-[var(--clarity)] hover:underline"
                    >
                      View full history ({totalChecks})
                    </Link>
                  </div>

                  {recentDecisions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No recent checks recorded yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {recentDecisions.map((item) => {
                        const verdict = (item.verdict as Decision) || 'WARN';
                        const catMeta =
                          CATEGORY_META[item.category as Category]?.shortLabel ??
                          item.category;
                        const outcomeLabel = formatOutcomeLabel(item.outcome);
                        return (
                          <li
                            key={item.id}
                            className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <VerdictBadge verdict={verdict} size="sm" />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-foreground tabular-nums">
                                  {formatINR(item.amount)} ·{' '}
                                  <span className="font-normal text-muted-foreground">
                                    {catMeta}
                                  </span>
                                </p>
                                {outcomeLabel && (
                                  <p className="text-xs text-muted-foreground">
                                    Choice: {outcomeLabel}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {formatRelative(item.created_at)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>

              {/* Row 4: Reference Rates */}
              <section
                aria-label="Reference rates"
                className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold font-display text-foreground">
                      What {formatINR(10000)} could alternatively become
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Illustrative comparison benchmarks for context. Never financial advice.
                    </p>
                  </div>
                  <Link
                    href="/data-sources"
                    className="text-xs font-medium text-[var(--clarity)] hover:underline"
                  >
                    Data sources & freshness ({sourcesQuery.data?.sources?.length ?? 5})
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-[12px] border border-border bg-background/60 p-4 space-y-2">
                    <p className="text-sm font-medium text-foreground">
                      24K gold for {formatINR(10000)}
                    </p>
                    <p className="text-lg font-semibold font-display text-foreground tabular-nums">
                      {goldRef ? `${Number(goldRef.grams).toFixed(3)} g` : '—'}
                      {goldRef?.inr_per_gram
                        ? ` (at ${formatINR(goldRef.inr_per_gram)}/g)`
                        : ''}
                    </p>
                    <SourceNote
                      source={goldRef?.source || 'Illustrative benchmark'}
                      freshness={goldRef?.freshness || 'illustrative'}
                    />
                  </div>

                  <div className="rounded-[12px] border border-border bg-background/60 p-4 space-y-2">
                    <p className="text-sm font-medium text-foreground">
                      1-year & 3-year fixed deposit
                    </p>
                    <p className="text-lg font-semibold font-display text-foreground tabular-nums">
                      {fdRef?.['1y']
                        ? `${formatINR(fdRef['1y'].maturity)} in 1y · ${formatINR(fdRef['3y'].maturity)} in 3y`
                        : '—'}
                    </p>
                    {fdRef?.['1y'] && (
                      <p className="text-xs text-muted-foreground tabular-nums">
                        At {formatNumberIN(fdRef['1y'].rate * 100, { maximumFractionDigits: 2 })}% p.a. quarterly compounding
                      </p>
                    )}
                    <SourceNote
                      source={fdRef?.source || 'Illustrative benchmark'}
                      freshness={fdRef?.freshness || 'illustrative'}
                    />
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>

      <BottomBar />
    </div>
  );
}
