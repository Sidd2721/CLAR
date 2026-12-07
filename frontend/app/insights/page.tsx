'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useQuery } from '@tanstack/react-query';
import { spring } from '@/lib/motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Activity, BarChart3, HelpCircle, PauseCircle, Table2, Wallet } from 'lucide-react';

import { PageShell, Reveal } from '@/components/page-shell';
import { MonthStepper, toMonthParam } from '@/components/clar/month-stepper';
import { DateRangePicker, type DateRangeValue } from '@/components/clar/date-range-picker';
import { formatDateIN, formatDateShortIN, isValidISODate } from '@/lib/dates';
import { toast } from 'sonner';
import { StatTile } from '@/components/clar/stat-tile';
import { Vessel } from '@/components/clar/vessel';
import {
  ChartFrame,
  ClarHatchDefs,
  GlassTip,
  clarBarGrad,
  clarTealGrad,
} from '@/components/clar/chart-frame';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { SamplePreviewShell } from '@/components/clar/sample-preview';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';

import { fetchMonthlyInsights, useSession } from '@/contexts/SessionContext';
import { APIError, getToken, type Category } from '@/lib/api/client';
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

function InsightsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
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

  const chartData = data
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
    : [];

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

  return (
    <PageShell
      title="Monthly insights"
      subtitle="See how often the five rules asked you to pause and where checked rupees concentrated."
      action={
        hasToken ? (
          <div className="flex flex-wrap items-center gap-3">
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
        ) : undefined
      }
    >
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
                note="Sample caution or pause share"
              />
              <StatTile
                icon={Wallet}
                label="Checked amount (Sample)"
                value={24500}
                format={(n) => formatINR(Math.round(n))}
                note="Sample monthly total"
              />
            </div>

            <ChartFrame
              title="Sample category concentration"
              description="Illustrative breakdown across categories (example only)."
              accessibleSummary="Sample category amounts: Shopping ₹9,500, Food ₹6,000, Travel ₹5,000, Other ₹4,000."
              height={220}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { name: 'Shopping', amount: 9500 },
                    { name: 'Food', amount: 6000 },
                    { name: 'Travel', amount: 5000 },
                    { name: 'Other', amount: 4000 },
                  ]}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <ClarHatchDefs />
                  <XAxis dataKey="name" tick={{ fill: 'var(--ink-2)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--ink-2)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Bar dataKey="amount" fill={clarTealGrad()} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartFrame>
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
          message={
            insightsQuery.error instanceof Error
              ? insightsQuery.error.message
              : 'Could not load monthly insights. Try again.'
          }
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
                note="Share of checks with caution or pause"
              />
              <button
                type="button"
                aria-expanded={showPauseHint}
                onClick={() => setShowPauseHint((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs text-brand-text hover:underline px-1"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                How pause rate is calculated
              </button>
              {showPauseHint && (
                <p className="text-xs text-muted-foreground rounded-[12px] border border-border bg-card/85 p-3">
                  (Think twice + Pause and reconsider) ÷ Total checks in {monthYearLabel}.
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
            <Reveal className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 py-2">
                  <Vessel
                    level={Math.max(8, Math.round(pauseRatePct))}
                    hue={pauseRatePct >= 50 ? 'warn' : 'teal'}
                    label="Pause rate"
                    valueText={formatPct(pauseRatePct)}
                    size="sm"
                    showLabel={false}
                  />
                  <div className="text-xs text-ink-2">
                    <p className="font-semibold text-ink">Monthly pause vessel</p>
                    <p>Share of checks flagged Think twice or Pause</p>
                  </div>
                </div>

                <LayoutGroup id="clar-insights-tabs">
                  <div
                    role="group"
                    aria-label="Visualization mode"
                    className="inline-flex rounded-xl border border-[var(--control-border)] bg-sunken p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={viewMode === 'chart'}
                      onClick={() => setViewMode('chart')}
                      className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        viewMode === 'chart'
                          ? 'text-ink font-semibold'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      {viewMode === 'chart' && (
                        <motion.span
                          layoutId={prefersReducedMotion ? undefined : 'clar-insights-view-pill'}
                          transition={spring.liquid}
                          className="absolute inset-0 rounded-lg bg-panel shadow-xs"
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
                      className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        viewMode === 'table'
                          ? 'text-ink font-semibold'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      {viewMode === 'table' && (
                        <motion.span
                          layoutId={prefersReducedMotion ? undefined : 'clar-insights-view-pill'}
                          transition={spring.liquid}
                          className="absolute inset-0 rounded-lg bg-panel shadow-xs"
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
                  <div className="glass rounded-[20px] p-5 space-y-3">
                    <h2 className="text-base font-semibold font-display text-ink">
                      Checks by verdict ({monthYearLabel})
                    </h2>
                    <table className="w-full text-sm text-left border-collapse">
                      <thead className="border-b border-line text-xs text-ink-2">
                        <tr>
                          <th scope="col" className="py-2 pr-3">Verdict</th>
                          <th scope="col" className="py-2 px-3 text-right">Checks</th>
                          <th scope="col" className="py-2 pl-3 text-right">Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line tabular-nums">
                        {chartData.map((row) => {
                          const share = data.total > 0 ? (row.value / data.total) * 100 : 0;
                          return (
                            <tr key={row.name}>
                              <td className="py-2.5 pr-3 font-medium text-ink">{row.name}</td>
                              <td className="py-2.5 px-3 text-right text-ink">{formatNumberIN(row.value)}</td>
                              <td className="py-2.5 pl-3 text-right text-ink-2">{formatPct(share)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="glass rounded-[20px] p-5 space-y-3">
                    <h2 className="text-base font-semibold font-display text-ink">
                      Checked by category ({monthYearLabel})
                    </h2>
                    <table className="w-full text-sm text-left border-collapse">
                      <thead className="border-b border-line text-xs text-ink-2">
                        <tr>
                          <th scope="col" className="py-2 pr-3">Category</th>
                          <th scope="col" className="py-2 px-3 text-right">Checks</th>
                          <th scope="col" className="py-2 pl-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line tabular-nums">
                        {categoryChartData.map((row) => (
                          <tr key={row.key}>
                            <td className="py-2.5 pr-3 font-medium text-ink">{row.name}</td>
                            <td className="py-2.5 px-3 text-right text-ink">{formatNumberIN(row.count)}</td>
                            <td className="py-2.5 pl-3 text-right text-ink">{formatINR(row.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <ChartFrame
                  title="Checks by verdict"
                  description={`Breakdown of every check run in ${monthYearLabel}.`}
                  accessibleSummary={`Looks fine: ${allowCount}, Think twice: ${warnCount}, Pause and reconsider: ${reflectCount}.`}
                  height={264}
                  action={
                    <Link
                      href={`/history?month=${monthParam}`}
                      className="text-xs font-medium text-brand-text hover:underline"
                    >
                      Inspect checks
                    </Link>
                  }
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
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
                        isAnimationActive={false}
                      >
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartFrame>

                <ChartFrame
                  title="Checked by category"
                  description="Total rupee amount evaluated across categories this month."
                  isEmpty={categoryChartData.length === 0}
                  height={264}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={categoryChartData}
                      margin={{ top: 10, right: 12, left: 6, bottom: 4 }}
                    >
                      <ClarHatchDefs />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: 'var(--ink-muted)', fontSize: 12 }}
                        axisLine={{ stroke: 'var(--line)' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: 'var(--ink-muted)', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        width={54}
                        tickFormatter={(val) => `₹${Math.round(Number(val))}`}
                      />
                      <Tooltip
                        cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                        content={<GlassTip formatValue={(v) => formatINR(Number(v))} />}
                      />
                      <Bar
                        dataKey="amount"
                        fill={clarTealGrad()}
                        radius={[8, 8, 2, 2]}
                        maxBarSize={50}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartFrame>
              </div>
              )}
            </Reveal>
          )}
        </div>
      ) : null}
    </PageShell>
  );
}

export default function InsightsPage() {
  return (
    <Suspense
      fallback={
        <PageShell
          title="Monthly insights"
          subtitle="See how often the five rules asked you to pause and where checked rupees concentrated."
        >
          <Skeleton variant="panel" className="h-72" />
        </PageShell>
      }
    >
      <InsightsContent />
    </Suspense>
  );
}
