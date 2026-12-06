'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { HelpCircle, LogIn } from 'lucide-react';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { MonthStepper, toMonthParam } from '@/components/clar/month-stepper';
import { StatLine } from '@/components/clar/stat-line';
import { ChartFrame, ClarHatchDefs } from '@/components/clar/chart-frame';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';

import { fetchMonthlyInsights, useSession } from '@/contexts/SessionContext';
import { APIError, getToken, type Category } from '@/lib/api/client';
import {
  CATEGORY_META,
  formatINR,
  formatMonthName,
  formatMonthYear,
  formatPercent,
  VERDICT_META,
} from '@/lib/format';

export default function InsightsPage() {
  const { isSignedIn, handleSessionExpired } = useSession();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [mounted, setMounted] = useState(false);
  const [showPauseHint, setShowPauseHint] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));
  const monthParam = toMonthParam(year, month);

  const insightsQuery = useQuery({
    queryKey: ['monthly-insights', monthParam],
    queryFn: () => fetchMonthlyInsights(monthParam),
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
  const pauseRatePct = data ? Math.round(Number(data.pause_rate ?? 0) * 100) : 0;

  const chartData = data
    ? [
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
      ]
    : [];

  const categoryChartData = useMemo(() => {
    if (!data?.by_category) return [];
    return Object.entries(data.by_category).map(([cat, raw]) => {
      const bucket = raw as { count?: number; amount?: number };
      return {
        name: CATEGORY_META[cat as Category]?.shortLabel ?? cat,
        amount: Number(bucket?.amount ?? 0),
        count: Number(bucket?.count ?? 0),
      };
    });
  }, [data?.by_category]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-24 md:pb-12">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
                Monthly insights
              </h1>
              <p className="text-base text-muted-foreground">
                {!mounted || !hasToken
                  ? 'See how often your checks prompted a pause each month.'
                  : data && data.total > 0
                    ? `In ${monthName}, ${formatPercent(pauseRatePct)} of your checks made you pause.`
                    : `Review your verdict mix for ${monthYearLabel}.`}
              </p>
            </div>

            {hasToken && (
              <MonthStepper
                year={year}
                month={month}
                onChange={(y, m) => {
                  setYear(y);
                  setMonth(m);
                }}
              />
            )}
          </header>

          {!mounted ? (
            <div className="space-y-4">
              <Skeleton variant="panel" className="h-28" />
              <Skeleton variant="panel" className="h-64" />
            </div>
          ) : !hasToken ? (
            <div className="rounded-[16px] border border-border bg-card p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-semibold font-display text-foreground">
                Sign in to view insights
              </h2>
              <p className="text-sm text-muted-foreground max-w-lg">
                Monthly summaries are calculated directly from your saved spending checks.
              </p>
              <Button asChild className="min-h-[44px] rounded-[10px]">
                <Link href="/login?next=/insights">
                  <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                  Sign in
                </Link>
              </Button>
            </div>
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatLine label={`Checks in ${monthName}`} value={data.total} />
                <div className="space-y-2">
                  <StatLine
                    label="Pause rate"
                    value={formatPercent(pauseRatePct)}
                    tone="clarity"
                    hint="Share of checks with caution or pause"
                  />
                  <button
                    type="button"
                    aria-expanded={showPauseHint}
                    onClick={() => setShowPauseHint((p) => !p)}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--clarity)] hover:underline px-1"
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    How pause rate is calculated
                  </button>
                  {showPauseHint && (
                    <p className="text-xs text-muted-foreground rounded-[10px] border border-border bg-card p-3">
                      (Think twice + Pause and reconsider) ÷ Total checks in {monthYearLabel}.
                    </p>
                  )}
                </div>
                <StatLine
                  label="Checked amount"
                  value={formatINR(data.amount_total ?? 0)}
                />
              </div>

              {data.total === 0 ? (
                <EmptyState
                  title={`No checks in ${monthYearLabel}`}
                  description="Use the arrows above to look at another month, or check a spend now."
                  actionLabel="Check a spend"
                  actionHref="/check"
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <ChartFrame
                    title="Checks by verdict"
                    description={`Breakdown of every check run in ${monthYearLabel}.`}
                    accessibleSummary={`Looks fine: ${allowCount}, Think twice: ${warnCount}, Pause and reconsider: ${reflectCount}.`}
                    height={260}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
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
                        <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={64} isAnimationActive={false}>
                          {chartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartFrame>

                  <ChartFrame
                    title="Checked by category"
                    description="Total amount evaluated across categories this month."
                    isEmpty={categoryChartData.length === 0}
                    height={260}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={categoryChartData}
                        margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                      >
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
                          width={52}
                          tickFormatter={(val) => `₹${Math.round(Number(val))}`}
                        />
                        <Tooltip
                          cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                          formatter={(val: unknown) => [formatINR(Number(val)), 'Checked']}
                          contentStyle={{
                            backgroundColor: 'var(--card)',
                            border: '1px solid var(--border)',
                            borderRadius: '10px',
                            color: 'var(--foreground)',
                            fontSize: '13px',
                          }}
                        />
                        <Bar
                          dataKey="amount"
                          fill="var(--clarity-bright)"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={48}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartFrame>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </main>

      <BottomBar />
    </div>
  );
}
