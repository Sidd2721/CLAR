'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  RefreshCw,
  Slash,
} from 'lucide-react';

import { Navbar } from '@/components/clar/navbar';
import { ErrorDisplay } from '@/components/clar/error-display';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { API_BASE_URL } from '@/lib/api/client';
import { formatDateTime } from '@/lib/utils/formatters';
import { cn } from '@/lib/utils';

type FreshnessState = 'fresh' | 'stale' | 'unavailable';

interface BenchmarkSourceRow {
  key: 'gold' | 'fd' | 'festivals' | 'currency';
  label: string;
  sourceName: string;
  sourceUrl?: string | null;
  valueText: string;
  fetchedAt?: string | null;
  freshness: FreshnessState;
  note?: string | null;
}

function normalizeFreshness(state: unknown): FreshnessState {
  if (state === 'fresh' || state === 'ready') return 'fresh';
  if (state === 'stale') return 'stale';
  return 'unavailable';
}

function FreshnessBadge({ state }: { state: FreshnessState }) {
  if (state === 'fresh') {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-[var(--verdict-allow-border)] bg-[var(--verdict-allow-bg)] text-[var(--verdict-allow)]"
      >
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Fresh
      </Badge>
    );
  }
  if (state === 'stale') {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-[var(--verdict-warn-border)] bg-[var(--verdict-warn-bg)] text-[var(--verdict-warn)]"
      >
        <Clock className="h-3 w-3" aria-hidden="true" />
        Stale
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="gap-1 border-border bg-muted text-muted-foreground"
    >
      <Slash className="h-3 w-3" aria-hidden="true" />
      Unavailable
    </Badge>
  );
}

export default function DataSourcesPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [rows, setRows] = useState<BenchmarkSourceRow[]>([]);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [statusRes, goldRes, fdRes, festRes] = await Promise.all([
        fetch(`${API_BASE_URL}/benchmarks/status`, { cache: 'no-store' }),
        fetch(`${API_BASE_URL}/benchmarks/gold?amount=1000`, {
          cache: 'no-store',
        }).catch(() => null),
        fetch(`${API_BASE_URL}/benchmarks/fd?amount=1000`, {
          cache: 'no-store',
        }).catch(() => null),
        fetch(`${API_BASE_URL}/benchmarks/festivals`, {
          cache: 'no-store',
        }).catch(() => null),
      ]);

      if (!statusRes.ok) {
        throw new Error('Could not fetch benchmark status.');
      }

      const statusData = await statusRes.json();
      const goldData = goldRes && goldRes.ok ? await goldRes.json() : null;
      const fdData = fdRes && fdRes.ok ? await fdRes.json() : null;
      const festData = festRes && festRes.ok ? await festRes.json() : null;

      setCheckedAt(statusData.checked_at ?? null);
      const s = statusData.sources ?? {};

      const goldState = normalizeFreshness(
        goldData?.cache_state ?? s.gold?.cache_state
      );
      const goldValue =
        goldData?.price_per_gram_inr != null
          ? `₹${goldData.price_per_gram_inr}/g (24K spot)`
          : goldData?.value != null
          ? `${goldData.value} ${goldData.unit ?? ''}`.trim()
          : 'Unavailable';

      const fdState = normalizeFreshness(
        fdData?.cache_state ?? s.fd?.cache_state
      );
      const fdValue =
        fdData?.annual_rate_percent != null
          ? `${fdData.annual_rate_percent}% p.a. (${fdData.years ?? 1}y reference)`
          : fdData?.note ?? s.fd?.note ?? 'Reference rate unavailable';

      const festState = normalizeFreshness(
        festData?.cache_state ?? s.festivals?.cache_state
      );
      const festValue =
        festData?.festival
          ? String(festData.festival)
          : festData?.value != null
          ? String(festData.value)
          : festData?.note ?? 'No upcoming festival cached';

      const fxRaw = s.frankfurter ?? s.currency ?? {};
      const fxState = normalizeFreshness(fxRaw.cache_state);
      const fxValue =
        fxRaw.value != null
          ? `${fxRaw.value} ${fxRaw.unit ?? 'INR/USD'}`
          : fxState === 'fresh'
          ? 'USD -> INR live reference'
          : 'Optional provider disabled';

      setRows([
        {
          key: 'gold',
          label: 'Gold',
          sourceName: goldData?.source ?? s.gold?.source ?? 'gold-api.com',
          sourceUrl: goldData?.source_url ?? s.gold?.source_url ?? null,
          valueText: goldValue,
          fetchedAt: goldData?.fetched_at ?? s.gold?.fetched_at ?? null,
          freshness: goldState,
        },
        {
          key: 'fd',
          label: 'FD reference',
          sourceName: fdData?.source ?? s.fd?.source ?? 'RBI / Bank FD Reference',
          sourceUrl: fdData?.source_url ?? s.fd?.source_url ?? null,
          valueText: fdValue,
          fetchedAt: fdData?.fetched_at ?? s.fd?.fetched_at ?? null,
          freshness: fdState,
          note: fdData?.note ?? s.fd?.note ?? null,
        },
        {
          key: 'festivals',
          label: 'Festivals',
          sourceName:
            festData?.source ?? s.festivals?.source ?? 'calendarific.com',
          sourceUrl: festData?.source_url ?? s.festivals?.source_url ?? null,
          valueText: festValue,
          fetchedAt: festData?.fetched_at ?? s.festivals?.fetched_at ?? null,
          freshness: festState,
        },
        {
          key: 'currency',
          label: 'Currency',
          sourceName: fxRaw.source ?? 'frankfurter.app',
          sourceUrl: fxRaw.source_url ?? null,
          valueText: fxValue,
          fetchedAt: fxRaw.fetched_at ?? null,
          freshness: fxState,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load data sources.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSources();
  }, [loadSources]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Data Sources
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Live benchmark feeds and cache freshness used to frame your spending checks.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={loadSources}
              disabled={loading}
              className="gap-2 self-start sm:self-auto"
            >
              <RefreshCw
                className={cn('h-4 w-4', loading && 'animate-spin')}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </div>

          {/* Plain explanation */}
          <Card className="border border-accent/30 bg-accent/5">
            <CardContent className="py-4 flex items-start gap-3">
              <Info className="h-5 w-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  These never change a verdict. They are context only.
                </p>
                <p className="text-xs text-muted-foreground">
                  If any external site is slow or offline, CLAR&apos;s deterministic decision engine still gives the exact same ALLOW, WARN, or REFLECT result.
                </p>
              </div>
            </CardContent>
          </Card>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : error ? (
            <ErrorDisplay message={error} onRetry={loadSources} />
          ) : (
            <Card className="border border-border shadow-sm overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <CardTitle className="text-lg">Benchmark Feeds</CardTitle>
                  {checkedAt && (
                    <CardDescription className="text-xs font-mono">
                      Checked {formatDateTime(checkedAt)}
                    </CardDescription>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-0 divide-y divide-border">
                {rows.map((row) => (
                  <div
                    key={row.key}
                    data-freshness={row.freshness}
                    className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4"
                  >
                    {/* 3px left edge bar: none for fresh, amber for stale, hatched for unavailable */}
                    {row.freshness === 'stale' && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-0 bottom-0 w-[3px] bg-amber-500"
                      />
                    )}
                    {row.freshness === 'unavailable' && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-0 bottom-0 w-[3px]"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(135deg, var(--muted-foreground) 0px, var(--muted-foreground) 3px, transparent 3px, transparent 6px)',
                        }}
                      />
                    )}

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-semibold text-sm">
                          {row.label}
                        </span>
                        <FreshnessBadge state={row.freshness} />
                      </div>
                      <div className="text-sm font-mono text-foreground">
                        {row.valueText}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          Source:{' '}
                          {row.sourceUrl ? (
                            <a
                              href={row.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground"
                            >
                              {row.sourceName}
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          ) : (
                            row.sourceName
                          )}
                        </span>
                        <span>
                          Fetched:{' '}
                          {row.fetchedAt
                            ? formatDateTime(row.fetchedAt)
                            : 'Not fetched yet'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
