'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, BarChart3, HelpCircle, PauseCircle, Table2, Wallet } from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { MonthStepper, toMonthParam } from '@/components/clar/month-stepper';
import { DateRangePicker, type DateRangeValue } from '@/components/clar/date-range-picker';
import { StatTile } from '@/components/clar/stat-tile';
import { Vessel } from '@/components/clar/vessel';
import {
  ChartFrame,
  ClarHatchDefs,
  GlassTip,
  LiquidChartCursor,
  clarBarGrad,
  useChartTokens,
} from '@/components/clar/chart-frame';
import { ExpenseVsSavingChart } from '@/components/charts/ExpenseVsSavingChart';
import SimpleBarGraph from '@/components/SimpleBarGraph';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { SamplePreviewShell } from '@/components/clar/sample-preview';
import { Skeleton } from '@/components/clar/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import {
  fetchActiveGoal,
  fetchMonthlyInsights,
  fetchUserProfile,
  useSession,
} from '@/contexts/SessionContext';
import { APIError, getToken, type Category } from '@/lib/api/client';
import { spring, useFxConfig } from '@/lib/motion';
import { formatDateIN, formatDateShortIN, isValidISODate } from '@/lib/dates';
import {
  CATEGORY_META,
  formatINR,
  formatMonthName,
  formatMonthYear,
  formatNumberIN,
  formatPct,
  VERDICT_META,
} from '@/lib/format';

function parseMonthQuery(raw: string | null): { year: number; month: number } {
  const now = new Date();
  if (raw && /^\d{4}-\d{2}$/.test(raw)) {
    const [y, m] = raw.split('-').map(Number);
    if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12) {
      return { year: y, month: m };
    }
  }
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

function ProfileVsGoalChart({
  isLoading,
  expense,
  saving,
}: {
  isLoading: boolean;
  expense: number;
  saving: number;
}) {
  if (isLoading) {
    return <Skeleton variant="panel" className="h-[290px]" />;
  }

  return (
    <ExpenseVsSavingChart
      expense={expense}
      saving={saving}
      title="Monthly bills vs goal saving"
      height={236}
    />
  );
}

function InsightsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const { isOff, isLite } = useFxConfig();
  const chartTokens = useChartTokens();
  const { isSignedIn, handleSessionExpired } = useSession();

  const initialYM = parseMonthQuery(searchParams.get('month'));
  const rawFrom = searchParams.get('from');
  const rawTo = searchParams.get('to');
  const hasUrlRange = rawFrom !== null || rawTo !== null;
  const validUrlRange =
    isValidISODate(rawFrom) && isValidISODate(rawTo) && rawFrom <= rawTo
      ? { from: rawFrom, to: rawTo }
      : null;

  const [year, setYear] = useState(initialYM.year);
  const [month, setMonth] = useState(initialYM.month);
  const [dateRange, setDateRange] = useState<DateRangeValue | null>(validUrlRange);
  const [mounted, setMounted] = useState(false);
  const [showPauseHint, setShowPauseHint] = useState(false);
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  useEffect(() => {
    setMounted(true);
    document.title = 'Monthly insights — CLAR';
    if (hasUrlRange && !validUrlRange) {
      toast.error('Invalid date range in URL. Showing monthly view.');
      router.replace(`/insights?month=${toMonthParam(year, month)}`, { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));
  const monthParam = toMonthParam(year, month);

  const insightsQuery = useQuery({
    queryKey: [
      'monthly-insights',
      dateRange ? `${dateRange.from}..${dateRange.to}` : monthParam,
    ],
    queryFn: () =>
      fetchMonthlyInsights(
        dateRange
          ? { date_from: dateRange.from, date_to: dateRange.to }
          : monthParam
      ),
    enabled: hasToken,
    staleTime: 30_000,
  });

  // Fetch profile & active goal in parallel with monthly insights so the pie chart never waterfalls.
  const profileQuery = useQuery({
    queryKey: ['user-profile'],
    queryFn: fetchUserProfile,
    enabled: hasToken,
    staleTime: 60_000,
  });

  const goalQuery = useQuery({
    queryKey: ['active-goal'],
    queryFn: fetchActiveGoal,
    enabled: hasToken,
    staleTime: 60_000,
  });

  useEffect(() => {
    const err = insightsQuery.error;
    if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
      handleSessionExpired();
    }
  }, [insightsQuery.error, handleSessionExpired]);

  const data = insightsQuery.data;
  const monthName = formatMonthName(year, month);
  const monthYearLabel = formatMonthYear(year, month);

  const allowCount = Number(data?.verdict_counts?.ALLOW ?? 0);
  const warnCount = Number(data?.verdict_counts?.WARN ?? 0);
  const reflectCount = Number(data?.verdict_counts?.REFLECT ?? 0);
  const pauseRatePct = data ? Number(data.pause_rate ?? 0) * 100 : 0;

  const chartData = useMemo(
    () =>
      data
        ? [
            {
              name: VERDICT_META.ALLOW.label,
              value: allowCount,
              fill: clarBarGrad('ALLOW'),
            },
            {
              name: VERDICT_META.WARN.label,
              value: warnCount,
              fill: clarBarGrad('WARN'),
            },
            {
              name: VERDICT_META.REFLECT.label,
              value: reflectCount,
              fill: clarBarGrad('REFLECT'),
            },
          ]
        : [],
    [data, allowCount, warnCount, reflectCount]
  );

  const categoryChartData = useMemo(() => {
    if (!data?.by_category) return [];
    return Object.entries(data.by_category).map(([cat, raw]) => {
      const bucket = raw as { count?: number; amount?: number };
      return {
        key: cat,
        name: CATEGORY_META[cat as Category]?.shortLabel ?? cat,
        amount: Number(bucket.amount ?? 0),
        count: Number(bucket.count ?? 0),
      };
    });
  }, [data?.by_category]);

  const categoryRecord = useMemo(() => {
    const out: Record<string, number> = {};
    for (const row of categoryChartData) {
      out[row.name] = row.amount;
    }
    return out;
  }, [categoryChartData]);

  const verdictTableRows = useMemo(
    () =>
      chartData.map((row) => {
        const total = data?.total ?? 0;
        const share = total > 0 ? (row.value / total) * 100 : 0;
        return {
          id: row.name,
          cells: [row.name, formatNumberIN(row.value), formatPct(share)],
        };
      }),
    [chartData, data?.total]
  );

  const shouldAnimateChart = !isOff && !prefersReducedMotion;

  return (
    <div className="space-y-6">
      {hasToken && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <MonthStepper
            year={year}
            month={month}
            disabled={Boolean(dateRange)}
            onChange={(y, m) => {
              setDateRange(null);
              setYear(y);
              setMonth(m);
              router.replace(`/insights?month=${toMonthParam(y, m)}`, { scroll: false });
            }}
          />
          <DateRangePicker
            value={dateRange}
            placeholder="Custom range"
            onChange={(nextRange) => {
              setDateRange(nextRange);
              if (nextRange) {
                router.replace(
                  `/insights?from=${nextRange.from}&to=${nextRange.to}`,
                  { scroll: false }
                );
              } else {
                router.replace(`/insights?month=${toMonthParam(year, month)}`, {
                  scroll: false,
                });
              }
            }}
          />
        </div>
      )}
      {!mounted ? (
        <Skeleton variant="panel" className="h-72" />
      ) : !hasToken ? (
        <SamplePreviewShell nextPath="/insights" ctaLabel="Sign in to view your insights">
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatTile
                icon={Activity}
                label="Checks this month (Sample)"
                value={12}
                format={(n) => formatNumberIN(Math.round(n))}
                note="Sample monthly checks"
              />
              <StatTile
                icon={PauseCircle}
                label="Pause rate (Sample)"
                value={41.7}
                format={(n) => formatPct(n)}
                tone="clarity"
                note="Share of checks skipped or delayed"
              />
              <StatTile
                icon={Wallet}
                label="Checked amount (Sample)"
                value={24500}
                format={(n) => formatINR(Math.round(n))}
                note="Sample monthly total"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <SimpleBarGraph
                data={{ Shopping: 9500, Food: 6000, Travel: 5000, Other: 4000 }}
                title="Sample category concentration"
                description="Example breakdown across categories."
                formatValue={(v) => formatINR(v)}
                height={220}
              />
              <ExpenseVsSavingChart
                expense={18000}
                saving={5000}
                title="Sample monthly bills vs goal saving"
                height={220}
              />
            </div>
          </div>
        </SamplePreviewShell>
      ) : insightsQuery.isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Skeleton variant="stat" />
            <Skeleton variant="stat" />
            <Skeleton variant="stat" />
          </div>
          <Skeleton variant="panel" className="h-72" />
        </div>
      ) : insightsQuery.error ? (
        <ErrorState
          error={insightsQuery.error}
          onRetry={() => insightsQuery.refetch()}
        />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
            <StatTile
              icon={Activity}
              label={
                dateRange
                  ? `Checks (${formatDateShortIN(dateRange.from)} – ${formatDateIN(dateRange.to)})`
                  : `Checks in ${monthName}`
              }
              value={data.total}
              format={(n) => formatNumberIN(Math.round(n))}
            />
            <div className="space-y-2">
              <StatTile
                icon={PauseCircle}
                label="Pause rate"
                value={pauseRatePct}
                format={(n) => formatPct(n)}
                tone="clarity"
                note="Share of checks skipped or delayed"
              />
              <button
                type="button"
                aria-expanded={showPauseHint}
                onClick={() => setShowPauseHint((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--brand-text)] hover:underline px-1"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                How pause rate is calculated
              </button>
              {showPauseHint && (
                <p className="text-xs text-[var(--ink-2)] rounded-[12px] border border-[var(--hairline)] bg-[var(--panel)] p-3">
                  (Skipped + Delayed outcomes) ÷ Total checks in {monthYearLabel}.
                </p>
              )}
            </div>
            <StatTile
              icon={Wallet}
              label="Checked amount"
              value={data.amount_total ?? 0}
              format={(n) => formatINR(Math.round(n))}
            />
          </div>

          {data.total === 0 ? (
            <EmptyState
              illustration="orb"
              title={`No checks in ${monthYearLabel}`}
              description="Use the month selector above to inspect another month, or run a fresh check."
              actionLabel="Check a spend"
              actionHref="/check"
            />
          ) : (
            <Reveal className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-3.5 rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] px-4 py-2.5 shadow-[var(--shadow-sm)]">
                  <Vessel
                    level={Math.max(0, Math.round(pauseRatePct))}
                    hue="brand"
                    label="Pause rate"
                    valueText={formatPct(pauseRatePct)}
                    size="sm"
                    showLabel={false}
                  />
                  <div className="text-xs text-[var(--ink-2)]">
                    <p className="font-semibold text-[var(--ink)]">Monthly pause rate</p>
                    <p>Share of checks skipped or delayed</p>
                  </div>
                </div>

                <LayoutGroup id="clar-insights-tabs">
                  <div
                    role="group"
                    aria-label="Visualization mode"
                    className="inline-flex rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)] p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={viewMode === 'chart'}
                      onClick={() => setViewMode('chart')}
                      className={`relative inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors min-h-[34px] ${
                        viewMode === 'chart'
                          ? 'text-[var(--ink)] font-semibold'
                          : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {viewMode === 'chart' && (
                        <motion.span
                          layoutId={isOff || prefersReducedMotion ? undefined : 'clar-insights-view-pill'}
                          transition={spring.liquid}
                          className="absolute inset-0 rounded-[8px] bg-[var(--panel)] shadow-xs"
                          aria-hidden="true"
                        />
                      )}
                      <BarChart3 className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                      <span className="relative z-10">Charts</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={viewMode === 'table'}
                      onClick={() => setViewMode('table')}
                      className={`relative inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors min-h-[34px] ${
                        viewMode === 'table'
                          ? 'text-[var(--ink)] font-semibold'
                          : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {viewMode === 'table' && (
                        <motion.span
                          layoutId={isOff || prefersReducedMotion ? undefined : 'clar-insights-view-pill'}
                          transition={spring.liquid}
                          className="absolute inset-0 rounded-[8px] bg-[var(--panel)] shadow-xs"
                          aria-hidden="true"
                        />
                      )}
                      <Table2 className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                      <span className="relative z-10">Data table</span>
                    </button>
                  </div>
                </LayoutGroup>
              </div>

              {viewMode === 'table' ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <Card tier="panel">
                    <CardHeader>
                      <CardTitle className="text-base">
                        Checks by verdict ({monthYearLabel})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead className="border-b border-[var(--hairline)] text-xs text-[var(--ink-2)]">
                          <tr>
                            <th scope="col" className="py-2 pr-3">Verdict</th>
                            <th scope="col" className="py-2 px-3 text-right">Checks</th>
                            <th scope="col" className="py-2 pl-3 text-right">Share</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--hairline)] clar-num tabular-nums">
                          {chartData.map((row) => {
                            const share = data.total > 0 ? (row.value / data.total) * 100 : 0;
                            return (
                              <tr key={row.name}>
                                <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">{row.name}</td>
                                <td className="py-2.5 px-3 text-right text-[var(--ink)]">{formatNumberIN(row.value)}</td>
                                <td className="py-2.5 pl-3 text-right text-[var(--ink-2)]">{formatPct(share)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>

                  <Card tier="panel">
                    <CardHeader>
                      <CardTitle className="text-base">
                        Checked by category ({monthYearLabel})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead className="border-b border-[var(--hairline)] text-xs text-[var(--ink-2)]">
                          <tr>
                            <th scope="col" className="py-2 pr-3">Category</th>
                            <th scope="col" className="py-2 px-3 text-right">Checks</th>
                            <th scope="col" className="py-2 pl-3 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--hairline)] clar-num tabular-nums">
                          {categoryChartData.map((row) => (
                            <tr key={row.key}>
                              <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">{row.name}</td>
                              <td className="py-2.5 px-3 text-right text-[var(--ink)]">{formatNumberIN(row.count)}</td>
                              <td className="py-2.5 pl-3 text-right text-[var(--ink)]">{formatINR(row.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <ChartFrame
                      title="Checks by verdict"
                      description={`Breakdown of every check run in ${monthYearLabel}.`}
                      accessibleSummary={`Looks fine: ${allowCount}, Think twice: ${warnCount}, Pause and reconsider: ${reflectCount}.`}
                      height={264}
                      tableColumns={['Verdict', 'Checks', 'Share']}
                      tableRows={verdictTableRows}
                      tableCaption={`Checks by verdict for ${monthYearLabel}`}
                      action={
                        <Link
                          href={`/history?month=${monthParam}`}
                          className="text-xs font-medium text-[var(--brand-text)] hover:underline"
                        >
                          Inspect checks
                        </Link>
                      }
                    >
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={264}>
                        <BarChart
                          data={chartData}
                          margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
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
                            width={32}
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
                            maxBarSize={64}
                            isAnimationActive={shouldAnimateChart}
                            animationBegin={0}
                            animationDuration={shouldAnimateChart ? (isLite ? 150 : 280) : 0}
                          >
                            {chartData.map((entry) => (
                              <Cell key={entry.name} fill={entry.fill} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartFrame>

                    <SimpleBarGraph
                      data={categoryRecord}
                      title="Checked by category"
                      description="Total rupee amount evaluated across categories this month."
                      formatValue={(v) => formatINR(v)}
                      height={264}
                    />
                  </div>

                  <ProfileVsGoalChart
                    isLoading={profileQuery.isLoading || goalQuery.isLoading}
                    expense={profileQuery.data?.essential_expenses ?? 0}
                    saving={goalQuery.data?.monthly_contribution ?? 0}
                  />
                </div>
              )}
            </Reveal>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function InsightsPage() {
  return (
    <PageShell
      title="Monthly insights"
      subtitle="See how often you paused on evaluated spends and where checked rupees concentrated."
    >
      <Suspense fallback={<Skeleton variant="panel" className="h-72" />}>
        <InsightsContent />
      </Suspense>
    </PageShell>
  );
}
