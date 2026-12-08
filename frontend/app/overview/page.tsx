'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useReducedMotion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BookmarkCheck,
  Lightbulb,
  PauseCircle,
  Pencil,
  Plus,
  Target,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { StatTile } from '@/components/clar/stat-tile';
import {
  ChartFrame,
  ClarHatchDefs,
  GlassTip,
  LiquidChartCursor,
  clarBarGrad,
  clarLiquidAreaGrad,
  useChartTokens,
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { useFxConfig } from '@/lib/motion';
import {
  CATEGORY_META,
  formatDateShort,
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
  const { isOff } = useFxConfig();
  const prefersReducedMotion = useReducedMotion();
  const chartTokens = useChartTokens();

  const [mounted, setMounted] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('0');
  const [goalMonthly, setGoalMonthly] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  useEffect(() => {
    setMounted(true);
    document.title = 'Your overview — CLAR';
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));

  const summaryQuery = useQuery({
    queryKey: ['overview-summary'],
    queryFn: fetchOverviewSummary,
    enabled: hasToken,
    staleTime: 30_000,
  });

  const recentQuery = useQuery({
    queryKey: ['decisions', 'recent', 8],
    queryFn: () => fetchRecentDecisions(8),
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
  const recentDecisions = useMemo(() => recentQuery.data ?? [], [recentQuery.data]);

  const allowCount = summary?.ALLOW ?? 0;
  const warnCount = summary?.WARN ?? 0;
  const reflectCount = summary?.REFLECT ?? 0;
  const totalChecks = summary?.total_decisions ?? summary?.total ?? 0;

  // pause_rate from backend is (skipped + delayed) / total_decisions (0..1 ratio)
  const pausedOrDelayedCount =
    summary?.pause_count ?? (summary?.skipped ?? 0) + (summary?.delayed ?? 0);
  const pauseRatePct =
    summary && typeof summary.pause_rate === 'number'
      ? summary.pause_rate * 100
      : totalChecks > 0
        ? (pausedOrDelayedCount / totalChecks) * 100
        : 0;

  const totalCheckedAmount = summary?.evaluated_amount ?? 0;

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

  const activitySeries = useMemo(() => {
    return [...recentDecisions]
      .reverse()
      .map((item, idx) => {
        const verdict = (item.verdict as Decision) || 'WARN';
        const cat = CATEGORY_META[item.category as Category]?.shortLabel ?? item.category;
        return {
          id: item.id,
          label: formatDateShort(item.created_at),
          tickLabel: `${idx + 1}. ${cat}`,
          amount: Number(item.amount ?? 0),
          category: cat,
          verdictLabel: VERDICT_META[verdict]?.label ?? verdict,
        };
      });
  }, [recentDecisions]);

  const verdictTableRows = useMemo(
    () =>
      verdictChartData.map((row) => ({
        id: row.key,
        cells: [
          row.name,
          formatNumberIN(row.value),
          totalChecks > 0 ? formatPct((row.value / totalChecks) * 100) : '0%',
        ],
      })),
    [verdictChartData, totalChecks]
  );

  const activityTableRows = useMemo(
    () =>
      activitySeries.map((row) => ({
        id: row.id,
        cells: [row.label, row.category, row.verdictLabel, formatINR(row.amount)],
      })),
    [activitySeries]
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
  const shouldAnimateChart = !isOff && !prefersReducedMotion;

  const activeGoalPct = activeGoal
    ? Math.min(
        100,
        Math.max(0, Math.round(((activeGoal.saved_amount ?? 0) / Math.max(activeGoal.target_amount, 1)) * 100))
      )
    : 0;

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
        <SamplePreviewShell
          nextPath="/overview"
          secondaryHref="/sandbox"
          secondaryLabel="Try practice mode"
        >
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatTile
                icon={Activity}
                label="Checks run (Sample)"
                value={14}
                format={(n) => formatNumberIN(Math.round(n))}
                note="Sample recorded evaluations"
                featuredTilt
              />
              <StatTile
                icon={PauseCircle}
                label="Pause rate (Sample)"
                value={43}
                format={(n) => formatPct(n)}
                note="Share of checks skipped or delayed"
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
                label="Skipped or delayed (Sample)"
                value={6}
                format={(n) => formatNumberIN(Math.round(n))}
                note="4 skipped, 2 delayed"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card tier="raised" className="lg:col-span-7">
                <CardHeader>
                  <CardTitle className="text-base">Sample checks by verdict</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-[12px] bg-[var(--panel)] border border-[var(--hairline)] p-3 space-y-1.5">
                      <VerdictBadge verdict="ALLOW" size="sm" />
                      <p className="font-display text-xl font-bold text-[var(--ink)] clar-num tabular-nums">
                        8
                      </p>
                    </div>
                    <div className="rounded-[12px] bg-[var(--panel)] border border-[var(--hairline)] p-3 space-y-1.5">
                      <VerdictBadge verdict="WARN" size="sm" />
                      <p className="font-display text-xl font-bold text-[var(--ink)] clar-num tabular-nums">
                        4
                      </p>
                    </div>
                    <div className="rounded-[12px] bg-[var(--panel)] border border-[var(--hairline)] p-3 space-y-1.5">
                      <VerdictBadge verdict="REFLECT" size="sm" />
                      <p className="font-display text-xl font-bold text-[var(--ink)] clar-num tabular-nums">
                        2
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card tier="raised" className="lg:col-span-5">
                <CardContent className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-end gap-3 shrink-0">
                    <Vessel
                      level={35}
                      hue="brand"
                      label="Emergency fund (Sample)"
                      valueText="35%"
                      size="sm"
                      showLabel={false}
                    />
                    <CoinTower saved={42000} target={120000} max={8} />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[var(--ink)]">
                        Emergency fund (Sample)
                      </p>
                      <span className="text-xs text-[var(--ink-2)]">Example</span>
                    </div>
                    <ProgressBar
                      value={42000}
                      max={120000}
                      valueLabel="₹42,000 of ₹1,20,000"
                      tone="clarity"
                    />
                  </div>
                </CardContent>
              </Card>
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
          error={summaryQuery.error}
          onRetry={() => summaryQuery.refetch()}
        />
      ) : (
        <div className="space-y-8">
          {/* Row 1: 4 Tactile Stat Tiles (featuredTilt on ONE hero stat tile only) */}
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
              featuredTilt
            />
            <StatTile
              icon={PauseCircle}
              label="Pause rate"
              value={pauseRatePct}
              format={(n) => formatPct(n)}
              note="Share of checks skipped or delayed"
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
              label="Skipped or delayed"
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
              description="Once you check a purchase, this overview fills with your recent activity chart, verdict mix, and goal progress."
              actionLabel="Check a spend"
              actionHref="/check"
              secondaryLabel="Explore practice mode"
              secondaryHref="/sandbox"
            />
          ) : (
            <Reveal className="space-y-6">
              {/* Row 2: Liquid Activity Chart & Verdict Breakdown with data-table toggles */}
              <section
                aria-label="Check summaries"
                className="grid grid-cols-1 lg:grid-cols-2 gap-5"
              >
                <ChartFrame
                  title="Recent check activity"
                  description="Latest saved spend checks in chronological order."
                  accessibleSummary={
                    activitySeries.length > 0
                      ? activitySeries
                          .map((r) => `${r.label} ${r.category}: ${formatINR(r.amount)}`)
                          .join(', ')
                      : 'No recent checks recorded.'
                  }
                  isEmpty={activitySeries.length === 0}
                  height={240}
                  tableColumns={['Date', 'Category', 'Verdict', 'Amount']}
                  tableRows={activityTableRows}
                  tableCaption="Recent spend checks"
                  action={
                    <Link
                      href="/history"
                      className="text-xs font-medium text-[var(--brand-text)] hover:underline"
                    >
                      Open history
                    </Link>
                  }
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={activitySeries}
                      margin={{ top: 16, right: 12, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid
                        vertical={false}
                        stroke={chartTokens.hairline}
                        strokeOpacity={0.65}
                      />
                      <XAxis
                        dataKey="tickLabel"
                        tick={{ fill: chartTokens.ink2, fontSize: 11 }}
                        axisLine={{ stroke: chartTokens.hairline }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: chartTokens.ink2, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={56}
                        tickFormatter={(val) => `₹${formatNumberIN(Math.round(Number(val)))}`}
                      />
                      <Tooltip
                        cursor={<LiquidChartCursor color={chartTokens.brandB} />}
                        content={
                          <GlassTip
                            formatValue={(v) => formatINR(Number(v))}
                          />
                        }
                      />
                      <Area
                        type="monotone"
                        dataKey="amount"
                        stroke={chartTokens.brandA}
                        strokeWidth={2.25}
                        fill={clarLiquidAreaGrad()}
                        filter="url(#clarAreaGlow)"
                        isAnimationActive={shouldAnimateChart}
                        animationBegin={0}
                        animationDuration={420}
                        activeDot={{
                          r: 5,
                          fill: chartTokens.brandB,
                          stroke: chartTokens.panel,
                          strokeWidth: 2,
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartFrame>

                <ChartFrame
                  title="Checks by verdict"
                  description="Totals across all checks on your account."
                  accessibleSummary={`Looks fine: ${allowCount}, Think twice: ${warnCount}, Pause and reconsider: ${reflectCount}.`}
                  isEmpty={totalChecks === 0}
                  height={240}
                  tableColumns={['Verdict', 'Checks', 'Share']}
                  tableRows={verdictTableRows}
                  tableCaption="Checks by verdict"
                  action={
                    <Link
                      href="/insights"
                      className="text-xs font-medium text-[var(--brand-text)] hover:underline"
                    >
                      Monthly insights
                    </Link>
                  }
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={verdictChartData}
                      margin={{ top: 20, right: 12, left: 0, bottom: 4 }}
                    >
                      <ClarHatchDefs />
                      <CartesianGrid
                        vertical={false}
                        stroke={chartTokens.hairline}
                        strokeOpacity={0.65}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: chartTokens.ink2, fontSize: 12 }}
                        axisLine={{ stroke: chartTokens.hairline }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: chartTokens.ink2, fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        width={34}
                      />
                      <Tooltip
                        cursor={<LiquidChartCursor color={chartTokens.brandB} />}
                        content={
                          <GlassTip
                            formatValue={(v) => `${formatNumberIN(Number(v))} checks`}
                          />
                        }
                      />
                      <Bar
                        dataKey="value"
                        radius={[8, 8, 2, 2]}
                        maxBarSize={56}
                        isAnimationActive={shouldAnimateChart}
                        animationBegin={0}
                        animationDuration={420}
                      >
                        <LabelList
                          dataKey="value"
                          position="top"
                          fill={chartTokens.ink2}
                          fontSize={12}
                        />
                        {verdictChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartFrame>
              </section>

              {/* One Insight Card */}
              <Card tier="panel" spotlight>
                <CardContent className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--brand-50)] text-[var(--brand-text)] border border-[var(--brand-100)]"
                      aria-hidden="true"
                    >
                      <Lightbulb className="h-5 w-5" />
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h2 className="text-base font-semibold font-display text-[var(--ink)]">
                        Outcome snapshot
                      </h2>
                      <p className="text-sm text-[var(--ink-2)] leading-relaxed">
                        You recorded skipped or delayed outcomes on{' '}
                        <span className="font-semibold text-[var(--ink)] clar-num tabular-nums">
                          {formatNumberIN(pausedOrDelayedCount)} of {formatNumberIN(totalChecks)}
                        </span>{' '}
                        checks ({formatPct(pauseRatePct)} pause rate).
                      </p>
                    </div>
                  </div>
                  <LiquidButton asChild liquidTone="surface" size="sm" className="shrink-0">
                    <Link href="/insights">Open insights</Link>
                  </LiquidButton>
                </CardContent>
              </Card>
            </Reveal>
          )}

          {/* Row 3: Goal + Recent Checks */}
          <Reveal>
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Active Goal Card */}
              <Card tier="raised" className="lg:col-span-5 gborder">
                <CardHeader className="flex items-center justify-between gap-2 space-y-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Target className="h-4 w-4 text-[var(--brand-text)] shrink-0" aria-hidden="true" />
                    <CardTitle className="text-lg truncate">Active savings goal</CardTitle>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingGoal((prev) => !prev)}
                    className="min-h-[36px] rounded-[10px] shrink-0"
                  >
                    <Pencil className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                    {editingGoal ? 'Cancel' : activeGoal ? 'Edit' : 'Set goal'}
                  </Button>
                </CardHeader>

                <CardContent className="space-y-4">
                  {editingGoal ? (
                    <form onSubmit={handleSaveGoal} className="space-y-3">
                      <div className="space-y-1">
                        <Label htmlFor="goal-title" className="text-xs text-[var(--ink-2)]">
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
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="space-y-1">
                          <Label htmlFor="goal-target" className="text-xs text-[var(--ink-2)]">
                            Target (₹)
                          </Label>
                          <Input
                            id="goal-target"
                            type="number"
                            min={1}
                            value={goalTarget}
                            onChange={(e) => setGoalTarget(e.target.value)}
                            placeholder="100000"
                            className="h-10 rounded-[10px] clar-num tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="goal-saved" className="text-xs text-[var(--ink-2)]">
                            Saved (₹)
                          </Label>
                          <Input
                            id="goal-saved"
                            type="number"
                            min={0}
                            value={goalSaved}
                            onChange={(e) => setGoalSaved(e.target.value)}
                            placeholder="25000"
                            className="h-10 rounded-[10px] clar-num tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="goal-monthly" className="text-xs text-[var(--ink-2)]">
                            Monthly (₹)
                          </Label>
                          <Input
                            id="goal-monthly"
                            type="number"
                            min={0}
                            value={goalMonthly}
                            onChange={(e) => setGoalMonthly(e.target.value)}
                            placeholder="5000"
                            className="h-10 rounded-[10px] clar-num tabular-nums"
                          />
                        </div>
                      </div>
                      <LiquidButton
                        type="submit"
                        loading={savingGoal}
                        loadingLabel="Saving goal"
                        className="w-full min-h-[42px]"
                      >
                        Save goal
                      </LiquidButton>
                    </form>
                  ) : activeGoal ? (
                    <div className="space-y-4">
                      <div className="flex flex-col gap-4">
                        <div className="flex items-end gap-4 shrink-0">
                          <Vessel
                            level={activeGoalPct}
                            hue="brand"
                            label={activeGoal.title}
                            valueText={`${activeGoalPct}%`}
                            savedAmount={activeGoal.saved_amount ?? 0}
                            targetAmount={activeGoal.target_amount}
                            size="md"
                            showLabel={false}
                          />
                          <CoinTower
                            saved={activeGoal.saved_amount ?? 0}
                            target={activeGoal.target_amount}
                            max={8}
                          />
                        </div>
                        <div className="w-full min-w-0">
                          <ProgressBar
                            label={activeGoal.title}
                            value={activeGoal.saved_amount ?? 0}
                            max={activeGoal.target_amount}
                            valueLabel={`${formatINR(activeGoal.saved_amount ?? 0)} / ${formatINR(activeGoal.target_amount)}`}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-[var(--ink-2)] clar-num tabular-nums">
                        <span>
                          Saving {formatINR(activeGoal.monthly_contribution)} each month
                        </span>
                        <Link
                          href="/goals"
                          className="text-[var(--brand-text)] font-medium hover:underline"
                        >
                          Manage goals
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-[var(--ink-2)]">
                        No goal saved yet. Add a target and monthly amount so every check shows
                        how much a purchase shifts your finish line.
                      </p>
                      <LiquidButton asChild liquidTone="surface" size="sm">
                        <Link href="/goals">Open goals workspace</Link>
                      </LiquidButton>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Checks */}
              <Card tier="panel" className="lg:col-span-7">
                <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
                  <CardTitle className="text-lg">Recent checks</CardTitle>
                  <Link
                    href="/history"
                    className="text-xs font-medium text-[var(--brand-text)] hover:underline clar-num tabular-nums"
                  >
                    View full history ({formatNumberIN(totalChecks)})
                  </Link>
                </CardHeader>

                <CardContent>
                  {recentDecisions.length === 0 ? (
                    <p className="text-sm text-[var(--ink-2)]">
                      No recent checks recorded yet.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {recentDecisions.slice(0, 6).map((item) => {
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
                                'clar-row-hover flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--hairline)] bg-[var(--panel)] px-3.5 py-2.5 transition-colors',
                                VERDICT_EDGE[verdict],
                              ].join(' ')}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <VerdictBadge verdict={verdict} size="sm" />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)] clar-num tabular-nums flex flex-wrap items-baseline gap-x-2">
                                    <span>{formatINR(item.amount)}</span>
                                    <span className="font-normal text-xs text-[var(--ink-2)]">
                                      {catMeta}
                                    </span>
                                  </p>
                                  {outcomeLabel && (
                                    <p className="text-xs text-[var(--ink-2)]">
                                      Choice: {outcomeLabel}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span className="text-xs text-[var(--ink-3)] clar-num tabular-nums">
                                {formatRelative(item.created_at)}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </section>
          </Reveal>

          {/* Row 4: Reference Rates */}
          <Reveal>
            <Card tier="panel">
              <CardHeader className="flex-row flex-wrap items-baseline justify-between gap-2 space-y-0">
                <div className="space-y-1">
                  <CardTitle className="text-lg">
                    What {formatINR(10000)} could alternatively become
                  </CardTitle>
                  <p className="text-sm text-[var(--ink-2)]">
                    Illustrative comparison benchmarks for context. Never financial advice.
                  </p>
                </div>
                <Link
                  href="/data-sources"
                  className="text-xs font-medium text-[var(--brand-text)] hover:underline"
                >
                  Data sources & freshness ({sourcesQuery.data?.sources?.length ?? 5})
                </Link>
              </CardHeader>

              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--sunken)]/50 p-4 space-y-2">
                  <p className="text-sm font-medium text-[var(--ink)]">
                    24K gold for {formatINR(10000)}
                  </p>
                  <p className="text-lg font-semibold font-display text-[var(--ink)] clar-num tabular-nums">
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

                <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--sunken)]/50 p-4 space-y-2">
                  <p className="text-sm font-medium text-[var(--ink)]">
                    1-year and 3-year fixed deposit
                  </p>
                  <p className="text-lg font-semibold font-display text-[var(--ink)] clar-num tabular-nums">
                    {fdRef?.['1y']
                      ? `${formatINR(fdRef['1y'].maturity)} in 1y, ${formatINR(fdRef['3y'].maturity)} in 3y`
                      : '—'}
                  </p>
                  {fdRef?.['1y'] && (
                    <p className="text-xs text-[var(--ink-2)] clar-num tabular-nums">
                      At {formatNumberIN(fdRef['1y'].rate * 100, { maximumFractionDigits: 2 })}% p.a. quarterly compounding
                    </p>
                  )}
                  <SourceNote
                    source={fdRef?.source || 'Illustrative benchmark'}
                    freshness={fdRef?.freshness || 'illustrative'}
                  />
                </div>
              </CardContent>
            </Card>
          </Reveal>
        </div>
      )}
    </PageShell>
  );
}
