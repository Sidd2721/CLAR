'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, RefreshCw, WifiOff } from 'lucide-react';

import { PageShell, Reveal } from '@/components/page-shell';
import { Banner } from '@/components/clar/banner';
import { SourceNote } from '@/components/clar/source-note';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';

import { fetchBenchmarkSources } from '@/contexts/SessionContext';
import { getBenchmarkCurrency, getBenchmarkFestivals } from '@/lib/api/client';
import { formatINR } from '@/lib/format';

function freshnessEdge(freshness?: string): string {
  const f = (freshness || '').toLowerCase();
  if (f.includes('live') || f.includes('fresh')) {
    return 'border-l-[3px] border-l-[var(--clarity)]';
  }
  if (f.includes('stale') || f.includes('delayed')) {
    return 'border-l-[3px] border-l-[var(--verdict-warn)]';
  }
  return 'border-l-[3px] border-l-[var(--accent)]';
}

function formatCheckedAt(ts: number): string {
  if (!ts) return 'Not checked yet';
  return new Date(ts).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function DataSourcesPage() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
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

  const sourcesQuery = useQuery({
    queryKey: ['benchmarks-sources'],
    queryFn: fetchBenchmarkSources,
    staleTime: 60_000,
  });

  const festivalsQuery = useQuery({
    queryKey: ['benchmarks-festivals'],
    queryFn: getBenchmarkFestivals,
    staleTime: 5 * 60_000,
  });

  const currencyQuery = useQuery({
    queryKey: ['benchmarks-currency', 1000],
    queryFn: () => getBenchmarkCurrency(1000),
    staleTime: 5 * 60_000,
  });

  const handleRefresh = () => {
    if (sourcesQuery.isFetching || !isOnline) return;
    void sourcesQuery.refetch();
    void festivalsQuery.refetch();
    void currencyQuery.refetch();
  };

  const lastChecked = Math.max(
    sourcesQuery.dataUpdatedAt || 0,
    festivalsQuery.dataUpdatedAt || 0,
    currencyQuery.dataUpdatedAt || 0
  );

  return (
    <PageShell
      title="Data sources & freshness"
      subtitle="Every external reference in CLAR displays its exact source and freshness state."
      width="max-w-[960px]"
      action={
        <div className="flex flex-col items-start sm:items-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleRefresh}
            disabled={!isOnline}
            aria-busy={sourcesQuery.isFetching}
            className="glass min-h-[44px] rounded-[12px] shrink-0"
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${sourcesQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {sourcesQuery.isFetching ? 'Refreshing...' : 'Refresh'}
          </Button>
          <p className="text-[11px] text-ink-2 inline-flex items-center gap-1 tabular-nums">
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
            You&apos;re offline. Showing any cached benchmark references; refresh when back online.
          </span>
        </Banner>
      )}

      <Banner variant="info" title="Deterministic core, honest references">
        Gold, fixed deposit, currency, and festival benchmarks shown below are illustrative
        defaults packaged in the engine so your checks stay fast and offline-resilient. They never
        change a verdict. Refresh re-queries the backend source endpoint and updates the check timestamp above.
      </Banner>

      {sourcesQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton variant="panel" className="h-32" />
          <Skeleton variant="panel" className="h-32" />
        </div>
      ) : sourcesQuery.error ? (
        <ErrorState
          message="Could not fetch benchmark source metadata right now."
          onRetry={handleRefresh}
        />
      ) : (
        <div className="space-y-6">
          <Reveal>
            <section
              aria-label="Benchmark table"
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {sourcesQuery.data?.sources.map((row) => (
                <div
                  key={row.benchmark}
                  className={[
                    'glass rounded-[18px] p-5 space-y-2.5',
                    freshnessEdge(row.freshness),
                  ].join(' ')}
                >
                  <p className="text-sm font-medium text-muted-foreground">{row.benchmark}</p>
                  <p className="text-xl font-semibold font-display text-foreground tabular-nums">
                    {row.value}
                  </p>
                  <SourceNote source={row.source} freshness={row.freshness} />
                </div>
              ))}
            </section>
          </Reveal>

          {festivalsQuery.data && (
            <Reveal>
              <section className="glass rounded-[20px] p-5 sm:p-6 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold font-display text-foreground">
                    Seasonal high-spend calendar ({festivalsQuery.data.country})
                  </h2>
                  <SourceNote
                    source={festivalsQuery.data.source}
                    freshness={festivalsQuery.data.freshness}
                  />
                </div>
                <ul className="divide-y divide-border">
                  {festivalsQuery.data.festivals.map((fest) => (
                    <li key={fest.name} className="py-3 flex flex-wrap justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-foreground">{fest.name}</p>
                        <p className="text-xs text-muted-foreground">{fest.note}</p>
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">{fest.month}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          )}

          {currencyQuery.data && (
            <Reveal>
              <section className="glass rounded-[20px] p-5 sm:p-6 space-y-2">
                <h2 className="text-lg font-semibold font-display text-foreground tabular-nums">
                  Currency reference check ({formatINR(currencyQuery.data.amount_inr)} equals $
                  {currencyQuery.data.amount_usd})
                </h2>
                <SourceNote
                  source={currencyQuery.data.source}
                  freshness={currencyQuery.data.freshness}
                />
              </section>
            </Reveal>
          )}
        </div>
      )}
    </PageShell>
  );
}
