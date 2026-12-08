'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Coins,
  Database,
  Landmark,
  RefreshCw,
  Scale,
  Timer,
  WifiOff,
  CalendarDays,
  ArrowLeftRight,
} from 'lucide-react';

import { PageShell, Reveal } from '@/components/page-shell';
import { Banner } from '@/components/clar/banner';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Skeleton } from '@/components/clar/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import {
  getBenchmarkAlternatives,
  getBenchmarkCurrency,
  getBenchmarkFd,
  getBenchmarkFestivals,
  getBenchmarkGold,
  getBenchmarkSources,
  getTimeCost,
} from '@/lib/api/client';
import { EASE_EXPRESSIVE, useFxConfig } from '@/lib/motion';
import { formatINR, formatNumberIN } from '@/lib/format';
import { cn } from '@/lib/utils';

type StatusTier = 'fresh' | 'cached' | 'unavailable';

function resolveStatusTier(freshness?: string | null, isError?: boolean): StatusTier {
  if (isError) return 'unavailable';
  const f = (freshness ?? '').toLowerCase();
  if (!f || f.includes('unavailable')) return 'unavailable';
  if (f.includes('live') || f.includes('fresh')) return 'fresh';
  return 'cached';
}

function StatusBadge({
  tier,
  detail,
  index,
}: {
  tier: StatusTier;
  detail?: string | null;
  index: number;
}) {
  const { isOff } = useFxConfig();
  const prefersReducedMotion = useReducedMotion();
  const showRipple = !isOff && !prefersReducedMotion;

  const config: Record<
    StatusTier,
    { label: string; icon: typeof CheckCircle2; classes: string; rippleColor: string }
  > = {
    fresh: {
      label: 'Fresh',
      icon: CheckCircle2,
      classes:
        'border-[var(--verdict-allow-line)] bg-[var(--verdict-allow-tint)] text-[var(--verdict-allow)]',
      rippleColor: 'var(--verdict-allow)',
    },
    cached: {
      label: 'Cached',
      icon: Clock,
      classes:
        'border-[var(--brand-btn)]/35 bg-[var(--brand-50)] text-[var(--brand-text)]',
      rippleColor: 'var(--brand-b)',
    },
    unavailable: {
      label: 'Unavailable',
      icon: AlertCircle,
      classes:
        'border-[var(--verdict-reflect-line)] bg-[var(--verdict-reflect-tint)] text-[var(--verdict-reflect)]',
      rippleColor: 'var(--verdict-reflect)',
    },
  };

  const { label, icon: Icon, classes, rippleColor } = config[tier];
  const fullText = detail && detail.toLowerCase() !== label.toLowerCase()
    ? `${label} (${detail})`
    : label;

  return (
    <span
      className={cn(
        'relative inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium shrink-0',
        classes
      )}
    >
      <span className="relative inline-flex items-center justify-center">
        {showRipple && (
          <motion.span
            aria-hidden="true"
            initial={{ scale: 0.9, opacity: 0.55 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{
              duration: 0.95,
              delay: Math.min(index, 7) * 0.04,
              ease: EASE_EXPRESSIVE,
            }}
            className="pointer-events-none absolute inset-0 rounded-full border"
            style={{ borderColor: rippleColor }}
          />
        )}
        <Icon className="relative h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </span>
      <span>{fullText}</span>
    </span>
  );
}

function formatCheckedAt(ts: number): string {
  if (!ts) return 'Not checked yet';
  return new Date(ts).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface BenchmarkCardShellProps {
  index: number;
  icon: typeof Coins;
  title: string;
  valueText: string;
  subtitle?: string;
  source: string;
  freshness?: string | null;
  updatedAt: number;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  children?: React.ReactNode;
}

function BenchmarkCardShell({
  index,
  icon: Icon,
  title,
  valueText,
  subtitle,
  source,
  freshness,
  updatedAt,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  children,
}: BenchmarkCardShellProps) {
  const tier = resolveStatusTier(freshness, isError);

  return (
    <Card tier="panel" spotlight className="h-full flex flex-col justify-between">
      <CardContent className="pt-1 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--brand-50)] text-[var(--brand-text)] border border-[var(--brand-100)]"
              aria-hidden="true"
            >
              <Icon className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold font-display text-[var(--ink)]">{title}</h2>
          </div>
          {!isLoading && (
            <StatusBadge tier={tier} detail={freshness} index={index} />
          )}
        </div>

        {isLoading ? (
          <div className="space-y-2 py-2">
            <Skeleton variant="line" className="h-6 w-2/3" />
            <Skeleton variant="line" className="h-4 w-1/2" />
          </div>
        ) : isError ? (
          <div className="rounded-[12px] border border-[var(--verdict-reflect-line)] bg-[var(--verdict-reflect-tint)] p-3 space-y-2">
            <p className="text-xs text-[var(--ink)] font-medium">
              {errorMessage || 'Could not load this benchmark right now.'}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="min-h-[34px] rounded-[10px] text-xs"
            >
              <RefreshCw className="mr-1.5 h-3 w-3" aria-hidden="true" />
              Retry card
            </Button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className="text-xl font-semibold font-display text-[var(--ink)] clar-num tabular-nums">
              {valueText}
            </p>
            {subtitle && (
              <p className="text-xs text-[var(--ink-2)] clar-num tabular-nums">{subtitle}</p>
            )}
            {children}
          </div>
        )}

        <div className="pt-2 border-t border-[var(--hairline)] text-xs text-[var(--ink-2)] space-y-0.5 clar-num tabular-nums">
          <p>
            Source: <span className="font-medium text-[var(--ink)]">{source}</span>
          </p>
          <p className="text-[var(--ink-3)]">
            Checked: {formatCheckedAt(updatedAt)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DataSourcesPage() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    document.title = 'Data sources & freshness — CLAR';
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const onOffline = () => setIsOnline(false);
    const onOnline = () => setIsOnline(true);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const goldQuery = useQuery({
    queryKey: ['benchmarks-gold', 10000],
    queryFn: () => getBenchmarkGold(10000),
    staleTime: 60_000,
    retry: 1,
  });

  const fdQuery = useQuery({
    queryKey: ['benchmarks-fd', 10000, 3],
    queryFn: () => getBenchmarkFd(10000, 3),
    staleTime: 60_000,
    retry: 1,
  });

  const timeCostQuery = useQuery({
    queryKey: ['benchmarks-time-cost', 6000, 200],
    queryFn: () => getTimeCost(6000, 200),
    staleTime: 60_000,
    retry: 1,
  });

  const alternativesQuery = useQuery({
    queryKey: ['benchmarks-alternatives', 10000],
    queryFn: () => getBenchmarkAlternatives(10000),
    staleTime: 60_000,
    retry: 1,
  });

  const festivalsQuery = useQuery({
    queryKey: ['benchmarks-festivals'],
    queryFn: getBenchmarkFestivals,
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const currencyQuery = useQuery({
    queryKey: ['benchmarks-currency', 1000],
    queryFn: () => getBenchmarkCurrency(1000),
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const sourcesQuery = useQuery({
    queryKey: ['benchmarks-sources'],
    queryFn: getBenchmarkSources,
    staleTime: 60_000,
    retry: 1,
  });

  const anyFetching =
    goldQuery.isFetching ||
    fdQuery.isFetching ||
    timeCostQuery.isFetching ||
    alternativesQuery.isFetching ||
    festivalsQuery.isFetching ||
    currencyQuery.isFetching ||
    sourcesQuery.isFetching;

  const anyFailed =
    goldQuery.isError ||
    fdQuery.isError ||
    timeCostQuery.isError ||
    alternativesQuery.isError ||
    festivalsQuery.isError ||
    currencyQuery.isError ||
    sourcesQuery.isError;

  const handleRefreshAll = () => {
    if (anyFetching || !isOnline) return;
    void goldQuery.refetch();
    void fdQuery.refetch();
    void timeCostQuery.refetch();
    void alternativesQuery.refetch();
    void festivalsQuery.refetch();
    void currencyQuery.refetch();
    void sourcesQuery.refetch();
  };

  const lastChecked = Math.max(
    goldQuery.dataUpdatedAt || 0,
    fdQuery.dataUpdatedAt || 0,
    timeCostQuery.dataUpdatedAt || 0,
    alternativesQuery.dataUpdatedAt || 0,
    festivalsQuery.dataUpdatedAt || 0,
    currencyQuery.dataUpdatedAt || 0,
    sourcesQuery.dataUpdatedAt || 0
  );

  return (
    <PageShell
      title="Data sources & freshness"
      subtitle="Every reference benchmark displays its source, freshness date in text, and independent availability status."
      action={
        <div className="flex flex-col items-start sm:items-end gap-1.5">
          <LiquidButton
            type="button"
            liquidTone="surface"
            onClick={handleRefreshAll}
            loading={anyFetching}
            loadingLabel="Refreshing benchmarks"
            disabled={!isOnline}
            disabledReason={!isOnline ? 'Reconnect to refresh benchmarks' : undefined}
            className="min-h-[44px] shrink-0"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh all
          </LiquidButton>
          <p className="text-[11px] text-[var(--ink-2)] inline-flex items-center gap-1 clar-num tabular-nums">
            <Clock className="h-3 w-3" aria-hidden="true" />
            Last checked: {formatCheckedAt(lastChecked)}
          </p>
        </div>
      }
    >
      {!isOnline && (
        <Banner variant="warning" title="Offline">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            You are offline. Showing cached references until your connection returns.
          </span>
        </Banner>
      )}

      {anyFailed && isOnline && (
        <Banner
          kind="partial_benchmark"
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              className="min-h-[34px] rounded-[10px]"
            >
              Retry failed
            </Button>
          }
        >
          One or more benchmark cards failed to load. Remaining cards stay usable.
        </Banner>
      )}

      <Banner variant="info" title="Deterministic core, honest references">
        Gold, fixed deposit, time-cost, currency, and festival references shown below are packaged for
        context and never alter a spending verdict.
      </Banner>

      {/* 7 Independent Benchmark Cards */}
      <Reveal>
        <section
          aria-label="Benchmark cards"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <BenchmarkCardShell
            index={0}
            icon={Coins}
            title="24K gold spot reference"
            valueText={
              goldQuery.data
                ? `${Number(goldQuery.data.grams).toFixed(3)} g for ${formatINR(goldQuery.data.amount)}`
                : '—'
            }
            subtitle={
              goldQuery.data
                ? `Rate: ${formatINR(goldQuery.data.inr_per_gram)} / gram`
                : undefined
            }
            source={goldQuery.data?.source ?? 'Gold benchmark'}
            freshness={goldQuery.data?.freshness}
            updatedAt={goldQuery.dataUpdatedAt}
            isLoading={goldQuery.isLoading}
            isError={goldQuery.isError}
            errorMessage={
              goldQuery.error instanceof Error ? goldQuery.error.message : undefined
            }
            onRetry={() => void goldQuery.refetch()}
          />

          <BenchmarkCardShell
            index={1}
            icon={Landmark}
            title="Fixed deposit (3-year)"
            valueText={
              fdQuery.data
                ? `${formatINR(fdQuery.data.maturity)} on ${formatINR(fdQuery.data.amount)}`
                : '—'
            }
            subtitle={
              fdQuery.data
                ? `${formatNumberIN(fdQuery.data.rate * 100, { maximumFractionDigits: 2 })}% p.a. quarterly compounding (${fdQuery.data.years}y)`
                : undefined
            }
            source={fdQuery.data?.source ?? 'FD benchmark'}
            freshness={fdQuery.data?.freshness}
            updatedAt={fdQuery.dataUpdatedAt}
            isLoading={fdQuery.isLoading}
            isError={fdQuery.isError}
            errorMessage={
              fdQuery.error instanceof Error ? fdQuery.error.message : undefined
            }
            onRetry={() => void fdQuery.refetch()}
          />

          <BenchmarkCardShell
            index={2}
            icon={Timer}
            title="Work-time cost"
            valueText={
              timeCostQuery.data
                ? `${formatNumberIN(timeCostQuery.data.hours, { maximumFractionDigits: 1 })} hours`
                : '—'
            }
            subtitle={
              timeCostQuery.data
                ? `${formatINR(timeCostQuery.data.amount)} at ${formatINR(timeCostQuery.data.hourly)}/hr (${timeCostQuery.data.days_of_work} workdays)`
                : undefined
            }
            source={timeCostQuery.data?.source ?? 'Time-cost formula'}
            freshness={timeCostQuery.data?.freshness}
            updatedAt={timeCostQuery.dataUpdatedAt}
            isLoading={timeCostQuery.isLoading}
            isError={timeCostQuery.isError}
            errorMessage={
              timeCostQuery.error instanceof Error ? timeCostQuery.error.message : undefined
            }
            onRetry={() => void timeCostQuery.refetch()}
          />

          <BenchmarkCardShell
            index={3}
            icon={Scale}
            title="Combined alternatives"
            valueText={
              alternativesQuery.data
                ? `${Number(alternativesQuery.data.gold.grams).toFixed(3)} g gold or ${formatINR(alternativesQuery.data.fd['3y'].maturity)}`
                : '—'
            }
            subtitle={
              alternativesQuery.data
                ? `1y FD: ${formatINR(alternativesQuery.data.fd['1y'].maturity)} · 5y FD: ${formatINR(alternativesQuery.data.fd['5y'].maturity)}`
                : undefined
            }
            source={alternativesQuery.data?.source ?? 'Alternatives bundle'}
            freshness={alternativesQuery.data?.freshness}
            updatedAt={alternativesQuery.dataUpdatedAt}
            isLoading={alternativesQuery.isLoading}
            isError={alternativesQuery.isError}
            errorMessage={
              alternativesQuery.error instanceof Error
                ? alternativesQuery.error.message
                : undefined
            }
            onRetry={() => void alternativesQuery.refetch()}
          />

          <BenchmarkCardShell
            index={4}
            icon={ArrowLeftRight}
            title="Currency reference (INR to USD)"
            valueText={
              currencyQuery.data
                ? `${formatINR(currencyQuery.data.amount_inr)} = $${currencyQuery.data.amount_usd}`
                : '—'
            }
            subtitle={
              currencyQuery.data
                ? `1 ${currencyQuery.data.base} = ${currencyQuery.data.rate} ${currencyQuery.data.target}`
                : undefined
            }
            source={currencyQuery.data?.source ?? 'Currency reference'}
            freshness={currencyQuery.data?.freshness}
            updatedAt={currencyQuery.dataUpdatedAt}
            isLoading={currencyQuery.isLoading}
            isError={currencyQuery.isError}
            errorMessage={
              currencyQuery.error instanceof Error ? currencyQuery.error.message : undefined
            }
            onRetry={() => void currencyQuery.refetch()}
          />

          <BenchmarkCardShell
            index={5}
            icon={CalendarDays}
            title="Seasonal high-spend calendar"
            valueText={
              festivalsQuery.data
                ? `${festivalsQuery.data.festivals.length} seasonal windows (${festivalsQuery.data.country})`
                : '—'
            }
            subtitle={
              festivalsQuery.data && festivalsQuery.data.festivals.length > 0
                ? festivalsQuery.data.festivals
                    .slice(0, 2)
                    .map((f) => `${f.name} (${f.month})`)
                    .join(' · ')
                : undefined
            }
            source={festivalsQuery.data?.source ?? 'Festival calendar'}
            freshness={festivalsQuery.data?.freshness}
            updatedAt={festivalsQuery.dataUpdatedAt}
            isLoading={festivalsQuery.isLoading}
            isError={festivalsQuery.isError}
            errorMessage={
              festivalsQuery.error instanceof Error ? festivalsQuery.error.message : undefined
            }
            onRetry={() => void festivalsQuery.refetch()}
          />
        </section>
      </Reveal>

      {/* Packaged Engine Benchmark Sources List */}
      <Reveal>
        <section aria-label="Engine benchmark registry" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[var(--brand-text)]" aria-hidden="true" />
              <h2 className="text-lg font-semibold font-display text-[var(--ink)]">
                Benchmark source registry
              </h2>
            </div>
            {sourcesQuery.data && (
              <StatusBadge
                tier={resolveStatusTier(sourcesQuery.data.freshness, sourcesQuery.isError)}
                detail={sourcesQuery.data.freshness}
                index={6}
              />
            )}
          </div>

          {sourcesQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton variant="panel" className="h-28" />
              <Skeleton variant="panel" className="h-28" />
            </div>
          ) : sourcesQuery.isError ? (
            <div className="rounded-[16px] border border-[var(--verdict-reflect-line)] bg-[var(--verdict-reflect-tint)] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-[var(--ink)]">
                <AlertCircle
                  className="h-4 w-4 text-[var(--verdict-reflect)] shrink-0"
                  aria-hidden="true"
                />
                <span>Could not load the engine benchmark source list.</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void sourcesQuery.refetch()}
                className="min-h-[36px] rounded-[10px]"
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Retry sources
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sourcesQuery.data?.sources.map((row, idx) => (
                <Card key={row.benchmark} tier="panel">
                  <CardContent className="pt-1 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[var(--ink-2)]">
                        {row.benchmark}
                      </p>
                      <StatusBadge
                        tier={resolveStatusTier(row.freshness, false)}
                        detail={row.freshness}
                        index={idx}
                      />
                    </div>
                    <p className="text-lg font-semibold font-display text-[var(--ink)] clar-num tabular-nums">
                      {row.value}
                    </p>
                    <p className="text-xs text-[var(--ink-2)] clar-num tabular-nums">
                      Source: <span className="font-medium text-[var(--ink)]">{row.source}</span> · Checked:{' '}
                      {formatCheckedAt(sourcesQuery.dataUpdatedAt)}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </Reveal>

      {/* Full Festivals Breakdown if available */}
      {festivalsQuery.data && festivalsQuery.data.festivals.length > 0 && (
        <Reveal>
          <Card tier="panel">
            <CardContent className="pt-1 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold font-display text-[var(--ink)]">
                  Seasonal high-spend dates ({festivalsQuery.data.country})
                </h2>
                <StatusBadge
                  tier={resolveStatusTier(festivalsQuery.data.freshness, false)}
                  detail={festivalsQuery.data.freshness}
                  index={6}
                />
              </div>
              <ul className="divide-y divide-[var(--hairline)]">
                {festivalsQuery.data.festivals.map((fest) => (
                  <li key={fest.name} className="py-3 flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-[var(--ink)]">{fest.name}</p>
                      <p className="text-xs text-[var(--ink-2)]">{fest.note}</p>
                    </div>
                    <span className="text-xs font-medium text-[var(--ink-2)] clar-num tabular-nums">
                      {fest.month}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </Reveal>
      )}
    </PageShell>
  );
}
