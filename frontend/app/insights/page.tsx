'use client';

import { useEffect, useState } from 'react';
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
import { LogIn } from 'lucide-react';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { MonthStepper } from '@/components/clar/month-stepper';
import { StatLine } from '@/components/clar/stat-line';
import { ChartFrame } from '@/components/clar/chart-frame';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';

import { useSession } from '@/contexts/SessionContext';
import { APIError, getMonthlyInsights, getToken } from '@/lib/api/client';
import { formatMonthName, formatMonthYear, formatPercent, VERDICT_META } from '@/lib/format';

export default function InsightsPage() {
  const { handleSessionExpired } = useSession();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasToken = mounted && Boolean(getToken());

  const insightsQuery = useQuery({
    queryKey: ['monthly-insights', year, month],
    queryFn: () => getMonthlyInsights(year, month),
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

  const chartData = data
    ? [
        { name: VERDICT_META.ALLOW.label, value: data.allow, color: 'var(--verdict-allow)' },
        { name: VERDICT_META.WARN.label, value: data.warn, color: 'var(--verdict-warn)' },
        { name: VERDICT_META.REFLECT.label, value: data.reflect, color: 'var(--verdict-reflect)' },
      ]
    : [];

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
                    ? `In ${monthName}, ${formatPercent(Math.round(data.mindful_rate))} of your checks made you pause.`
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
                Monthly summaries are calculated from your saved spending checks.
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Skeleton variant="panel" className="h-28" />
                <Skeleton variant="panel" className="h-28" />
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatLine label="Total checks" value={data.total} />
                <StatLine
                  label="Pause rate"
                  value={formatPercent(Math.round(data.mindful_rate))}
                  tone="clarity"
                />
              </div>

              {data.total === 0 ? (
                <EmptyState
                  title={`No checks recorded in ${monthYearLabel}`}
                  description="Run a spending check to see your verdict distribution for the month."
                  actionLabel="Check a spend"
                  actionHref="/check"
                />
              ) : (
                <ChartFrame
                  title={`Checks in ${monthYearLabel}`}
                  height={260}
                  footer="Pause rate is the share of checks that returned Think twice or Pause and reconsider."
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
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
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartFrame>
              )}

              <p className="text-xs text-muted-foreground">
                Pause rate = (Think twice + Pause and reconsider) / total checks in {monthYearLabel}.
              </p>
            </div>
          ) : null}
        </div>
      </main>

      <BottomBar />
    </div>
  );
}
