'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  CartesianGrid,
  LabelList,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Plus,
  LogIn,
  Pencil,
  Target,
  Activity,
  PauseCircle,
  Wallet,
  BookmarkCheck,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { StatTile } from '@/components/clar/stat-tile';
import {
  ChartFrame,
  ClarHatchDefs,
  GlassTip,
  clarBarGrad,
  clarTealGrad,
} from '@/components/clar/chart-frame';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { ProgressBar } from '@/components/clar/progress-bar';
import { CoinTower } from '@/components/clar/coin-tower';
import { Vessel } from '@/components/clar/vessel';
import { LiquidButton } from '@/components/clar/liquid-button';
import { SamplePreviewShell } from '@/components/clar/sample-preview';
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
  formatPct,
  formatRelative,
  VERDICT_META,
} from '@/lib/format';

const VERDICT_EDGE: Record<Decision, string> = {
  ALLOW: 'border-l-[3px] border-l-[var(--verdict-allow)]',
  WARN: 'border-l-[3px] border-l-[var(--verdict-warn)]',
  REFLECT: 'border-l-[3px] border-l-[var(--verdict-reflect)]',
};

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
      ? summary.pause_rate * 100
      : totalChecks > 0
        ? ((warnCount + reflectCount) / totalChecks) * 100
        : 0;

  const totalCheckedAmount = summary?.evaluated_amount ?? 0;
  const pausedOrDelayedCount = (summary?.skipped ?? 0) + (summary?.delayed ?? 0);

  const verdictChartData = useMemo(
    () => [
      {
        key: 'ALLOW' as Decision,
        name: VERDICT_META.ALLOW.label,
        value: allowCount,
        fill: clarBarGrad('ALLOW'),
      },
      {
        key: 'WARN' as Decision,
        name: VERDICT_META.WARN.label,
        value: warnCount,
        fill: clarBarGrad('WARN'),
      },
      {
        key: 'REFLECT' as Decision,
        name: VERDICT_META.REFLECT.label,
        value: reflectCount,
        fill: clarBarGrad('REFLECT'),
      },
    ],
    [allowCount, warnCount, reflectCount]
  );

  const outcomeChartData = useMemo(
    () => [
      { name: 'Total checks', count: totalChecks },
      { name: 'Paused or warned', count: summary?.pause_count ?? 0 },
      { name: 'Skipped or delayed', count: pausedOrDelayedCount },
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
    <PageShell
      title="Your overview"
      subtitle="Every check evaluated with the same five deterministic rules, plus your goal progress."
      action={
        <LiquidButton asChild size="lg" className="min-h-[44px] shrink-0 px-5">
          <Link href="/check">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Check a spend
          </Link>
        </LiquidButton>
      }
    >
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
        <SamplePreviewShell nextPath="/overview" secondaryHref="/sandbox" secondaryLabel="Try practice mode">
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatTile
                icon={Activity}
                label="Checks run (Sample)"
                value={14}
                format={(n) => formatNumberIN(Math.round(n))}
                note="Sample recorded evaluations"
              />
              <StatTile
                icon={PauseCircle}
                label="Pause rate (Sample)"
                value={43}
                format={(n) => formatPct(n)}
                note="Think twice or Pause and reconsider"
                tone="clarity"
              />
              <StatTile
                icon={Wallet}
                label="Total checked (Sample)"
                value={28400}
                format={(n) => formatINR(Math.round(n))}
                note="Sample cumulative amount"
              />
              <StatTile
                icon={BookmarkCheck}
                label="Skipped or waited (Sample)"
                value={6}
                format={(n) => formatNumberIN(Math.round(n))}
                note="Sample paused decisions"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 glass rounded-[20px] p-5 space-y-4">
                <h2 className="text-base font-semibold font-display text-ink">
                  Sample checks by verdict
                </h2>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-surface border border-line p-3 space-y-1">
                    <VerdictBadge verdict="ALLOW" size="sm" />
                    <p className="font-display text-xl font-bold text-ink tabular-nums">8</p>
                  </div>
                  <div className="rounded-xl bg-surface border border-line p-3 space-y-1">
                    <VerdictBadge verdict="WARN" size="sm" />
                    <p className="font-display text-xl font-bold text-ink tabular-nums">4</p>
                  </div>
                  <div className="rounded-xl bg-surface border border-line p-3 space-y-1">
                    <VerdictBadge verdict="REFLECT" size="sm" />
                    <p className="font-display text-xl font-bold text-ink tabular-nums">2</p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 glass rounded-[20px] p-5 flex items-center gap-4">
                <CoinTower saved={42000} target={120000} />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">Emergency fund (Sample)</p>
                    <span className="text-xs text-ink-2">Sample goal</span>
                  </div>
                  <ProgressBar
                    value={42000}
                    max={120000}
                    valueLabel="₹42,000 of ₹1,20,000"
                    tone="clarity"
                  />
                </div>
              </div>
            </div>
          </div>
        </SamplePreviewShell>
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
          {/* Row 1: 4 Tactile Glass Stat Tiles */}
          <section
            aria-label="Key totals"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <StatTile
              icon={Activity}
              label="Checks run"
              value={totalChecks}
              format={(n) => formatNumberIN(Math.round(n))}
              note="All recorded evaluations"
            />
            <StatTile
              icon={PauseCircle}
              label="Pause rate"
              value={pauseRatePct}
              format={(n) => formatPct(n)}
              note="Think twice or Pause and reconsider"
              tone="clarity"
            />
            <StatTile
              icon={Wallet}
              label="Total checked"
              value={totalCheckedAmount}
              format={(n) => formatINR(Math.round(n))}
              note="Combined rupee amount checked"
            />
            <StatTile
              icon={BookmarkCheck}
              label="Skipped or waited"
              value={pausedOrDelayedCount}
              format={(n) => formatNumberIN(Math.round(n))}
              note={`${summary?.skipped ?? 0} skipped, ${summary?.delayed ?? 0} delayed`}
              tone="allow"
            />
          </section>

          {totalChecks === 0 ? (
            <EmptyState
              illustration="slabs"
              title="Run your first spend check"
              description="Once you check a purchase, this overview fills with your verdict mix, goal delay, and saved outcomes."
              actionLabel="Check a spend"
              actionHref="/check"
              secondaryLabel="Explore practice mode"
              secondaryHref="/sandbox"
            />
          ) : (
            /* Row 2: Two Charts */
            <Reveal>
              <section
                aria-label="Check summaries"
                className="grid grid-cols-1 lg:grid-cols-2 gap-5"
              >
                <ChartFrame
                  title="Checks by verdict"
                  description="Totals across all checks on your account."
                  accessibleSummary={`Looks fine: ${allowCount}, Think twice: ${warnCount}, Pause and reconsider: ${reflectCount}.`}
                  isEmpty={totalChecks === 0}
                  height={236}
                  action={
                    <Link
                      href="/history"
                      className="text-xs font-medium text-brand-text hover:underline"
                    >
                      Open history
                    </Link>
                  }
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={verdictChartData}
                      margin={{ top: 20, right: 12, left: 0, bottom: 4 }}
                    >
                      <ClarHatchDefs />
                      <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.55} />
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
                        width={34}
                      />
                      <Tooltip
                        cursor={{ fill: 'var(--muted)', opacity: 0.3 }}
                        content={
                          <GlassTip
                            formatValue={(v) => `${formatNumberIN(Number(v))} checks`}
                          />
                        }
                      />
                      <Bar
                        dataKey="value"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={56}
                        isAnimationActive={false}
                      >
                        <LabelList
                          dataKey="value"
                          position="top"
                          fill="var(--ink-2)"
                          fontSize={12}
                        />
                        {verdictChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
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
                  height={236}
                  action={
                    <Link
                      href="/history?outcome=skipped"
                      className="text-xs font-medium text-brand-text hover:underline"
                    >
                      Skipped items
                    </Link>
                  }
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={outcomeChartData}
                      margin={{ top: 20, right: 12, left: 4, bottom: 4 }}
                    >
                      <ClarHatchDefs />
                      <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.55} />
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
                        cursor={{ fill: 'var(--muted)', opacity: 0.3 }}
                        content={
                          <GlassTip
                            formatValue={(v) => `${formatNumberIN(Number(v))} checks`}
                          />
                        }
                      />
                      <Bar
                        dataKey="count"
                        fill={clarTealGrad()}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={56}
                        isAnimationActive={false}
                      >
                        <LabelList
                          dataKey="count"
                          position="top"
                          fill="var(--ink-2)"
                          fontSize={12}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartFrame>
              </section>
            </Reveal>
          )}

          {/* Row 3: Goal + Recent Checks */}
          <Reveal>
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Active Goal Card */}
              <div className="lg:col-span-5 raised gborder rounded-[20px] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-[var(--clarity)]" aria-hidden="true" />
                    <h2 className="text-lg font-semibold font-display text-foreground">
                      Active savings goal
                    </h2>
                  </div>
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
                      className="btn-primary w-full min-h-[40px] rounded-[10px]"
                    >
                      {savingGoal ? 'Saving...' : 'Save goal'}
                    </Button>
                  </form>
                ) : activeGoal ? (
                  <div className="space-y-4">
                    <div className="flex items-end gap-4">
                      <Vessel
                        level={Math.min(
                          100,
                          Math.max(6, Math.round(((activeGoal.saved_amount ?? 0) / Math.max(activeGoal.target_amount, 1)) * 100))
                        )}
                        hue="teal"
                        label={activeGoal.title}
                        valueText={`${Math.min(100, Math.round(((activeGoal.saved_amount ?? 0) / Math.max(activeGoal.target_amount, 1)) * 100))}%`}
                        size="sm"
                        showLabel={false}
                      />
                      <div className="flex-1 min-w-0">
                        <ProgressBar
                          label={activeGoal.title}
                          value={activeGoal.saved_amount ?? 0}
                          max={activeGoal.target_amount}
                          valueLabel={`${formatINR(activeGoal.saved_amount ?? 0)} / ${formatINR(activeGoal.target_amount)}`}
                        />
                      </div>
                      <CoinTower
                        saved={activeGoal.saved_amount ?? 0}
                        target={activeGoal.target_amount}
                        max={8}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                      <span>
                        Saving {formatINR(activeGoal.monthly_contribution)} each month
                      </span>
                      <Link
                        href="/goals"
                        className="text-brand-text font-medium hover:underline"
                      >
                        Manage goals
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      No goal saved yet. Add a target and monthly amount so every check shows
                      how much a purchase shifts your finish line.
                    </p>
                    <Link
                      href="/goals"
                      className="inline-block text-xs font-medium text-brand-text hover:underline"
                    >
                      Open goals workspace
                    </Link>
                  </div>
                )}
              </div>

              {/* Recent 6 checks */}
              <div className="lg:col-span-7 glass rounded-[20px] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold font-display text-foreground">
                    Recent checks
                  </h2>
                  <Link
                    href="/history"
                    className="text-xs font-medium text-brand-text hover:underline"
                  >
                    View full history ({totalChecks})
                  </Link>
                </div>

                {recentDecisions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No recent checks recorded yet.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {recentDecisions.map((item) => {
                      const verdict = (item.verdict as Decision) || 'WARN';
                      const catMeta =
                        CATEGORY_META[item.category as Category]?.shortLabel ??
                        item.category;
                      const outcomeLabel = formatOutcomeLabel(item.outcome);
                      return (
                        <li key={item.id}>
                          <Link
                            href={`/history?id=${item.id}`}
                            className={[
                              'flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border bg-card/70 hover:bg-card px-3.5 py-2.5 transition-colors',
                              VERDICT_EDGE[verdict],
                            ].join(' ')}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <VerdictBadge verdict={verdict} size="sm" />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-foreground tabular-nums flex flex-wrap items-baseline gap-x-2">
                                  <span>{formatINR(item.amount)}</span>
                                  <span className="font-normal text-xs text-muted-foreground">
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
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          </Reveal>

          {/* Row 4: Reference Rates */}
          <Reveal>
            <section
              aria-label="Reference rates"
              className="glass rounded-[20px] p-5 sm:p-6 space-y-4"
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
                  className="text-xs font-medium text-brand-text hover:underline"
                >
                  Data sources & freshness ({sourcesQuery.data?.sources?.length ?? 5})
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[14px] border border-border bg-card/70 p-4 space-y-2">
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

                <div className="rounded-[14px] border border-border bg-card/70 p-4 space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    1-year and 3-year fixed deposit
                  </p>
                  <p className="text-lg font-semibold font-display text-foreground tabular-nums">
                    {fdRef?.['1y']
                      ? `${formatINR(fdRef['1y'].maturity)} in 1y, ${formatINR(fdRef['3y'].maturity)} in 3y`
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
          </Reveal>
        </div>
      )}
    </PageShell>
  );
}
