'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, History as HistoryIcon, LogIn, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { MonthStepper, toMonthParam } from '@/components/clar/month-stepper';
import { DateRangePicker, type DateRangeValue } from '@/components/clar/date-range-picker';
import { formatDateShortIN, isValidISODate } from '@/lib/dates';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { ReasonList } from '@/components/clar/reason-list';
import { OutcomePicker } from '@/components/clar/outcome-picker';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  downloadDecisionsCsv,
  fetchDecisionsList,
  formatOutcomeLabel,
  removeDecision,
  submitOutcomeFeedback,
  useSession,
  type SpendOutcome,
} from '@/contexts/SessionContext';
import {
  APIError,
  getToken,
  type ApiOutcome,
  type Category,
  type Decision,
  type DecisionItemResponse,
} from '@/lib/api/client';
import {
  CANONICAL_CATEGORIES,
  CATEGORY_META,
  formatDateShort,
  formatINR,
  formatNumberIN,
  formatRelative,
} from '@/lib/format';

type DecisionRow = DecisionItemResponse;

const VERDICT_EDGE: Record<Decision, string> = {
  ALLOW: 'border-l-[3px] border-l-[var(--verdict-allow)]',
  WARN: 'border-l-[3px] border-l-[var(--verdict-warn)]',
  REFLECT: 'border-l-[3px] border-l-[var(--verdict-reflect)]',
};

function apiToSpendOutcome(raw: string | null | undefined): SpendOutcome | null {
  switch (raw?.toLowerCase()) {
    case 'purchased':
      return 'Purchased';
    case 'delayed':
      return 'Delayed';
    case 'skipped':
    case 'skip':
      return 'Skip';
    case 'undecided':
      return 'Undecided';
    default:
      return null;
  }
}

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

function HistoryContent() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isSignedIn, handleSessionExpired } = useSession();

  const initialYM = parseMonthQuery(searchParams.get('month'));
  const rawFrom = searchParams.get('from');
  const rawTo = searchParams.get('to');
  const hasUrlRange = rawFrom !== null || rawTo !== null;
  const validUrlRange =
    isValidISODate(rawFrom) && isValidISODate(rawTo) && rawFrom <= rawTo
      ? { from: rawFrom, to: rawTo }
      : null;

  const initialVerdict = (searchParams.get('verdict') || 'all') as 'all' | Decision;
  const initialCategory = (searchParams.get('category') || 'all') as 'all' | Category;
  const initialOutcome = (searchParams.get('outcome') || 'all') as 'all' | ApiOutcome;
  const targetIdParam = searchParams.get('id');

  const [year, setYear] = useState(initialYM.year);
  const [month, setMonth] = useState(initialYM.month);
  const [dateRange, setDateRange] = useState<DateRangeValue | null>(validUrlRange);
  const [verdictFilter, setVerdictFilter] = useState<'all' | Decision>(
    ['ALLOW', 'WARN', 'REFLECT'].includes(initialVerdict) ? initialVerdict : 'all'
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | Category>(
    CANONICAL_CATEGORIES.includes(initialCategory as Category) ? initialCategory : 'all'
  );
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | ApiOutcome>(
    ['skipped', 'delayed', 'purchased', 'undecided'].includes(initialOutcome)
      ? initialOutcome
      : 'all'
  );
  const [mounted, setMounted] = useState(false);
  const [limit, setLimit] = useState(50);

  const [selectedRow, setSelectedRow] = useState<DecisionRow | null>(null);
  const [confirmSheetDelete, setConfirmSheetDelete] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (hasUrlRange && !validUrlRange) {
      toast.error('Invalid date range in URL. Showing monthly view.');
      const p = new URLSearchParams();
      p.set('month', toMonthParam(year, month));
      if (verdictFilter !== 'all') p.set('verdict', verdictFilter);
      if (categoryFilter !== 'all') p.set('category', categoryFilter);
      if (outcomeFilter !== 'all') p.set('outcome', outcomeFilter);
      router.replace(`/history?${p.toString()}`, { scroll: false });
    }
    // Run once on initial mount when URL has invalid range params
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncUrlParams = useCallback(
    (next: {
      monthStr?: string;
      range?: DateRangeValue | null;
      verdict?: string;
      category?: string;
      outcome?: string;
    }) => {
      const p = new URLSearchParams();
      const activeRange = next.range !== undefined ? next.range : dateRange;
      if (activeRange) {
        p.set('from', activeRange.from);
        p.set('to', activeRange.to);
      } else {
        const m = next.monthStr ?? toMonthParam(year, month);
        p.set('month', m);
      }
      const v = next.verdict ?? verdictFilter;
      const c = next.category ?? categoryFilter;
      const o = next.outcome ?? outcomeFilter;
      if (v && v !== 'all') p.set('verdict', v);
      if (c && c !== 'all') p.set('category', c);
      if (o && o !== 'all') p.set('outcome', o);
      router.replace(`/history?${p.toString()}`, { scroll: false });
    },
    [dateRange, year, month, verdictFilter, categoryFilter, outcomeFilter, router]
  );

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));
  const monthParam = toMonthParam(year, month);

  const decisionsQuery = useQuery({
    queryKey: [
      'decisions',
      'history',
      dateRange ? `${dateRange.from}..${dateRange.to}` : monthParam,
      verdictFilter,
      categoryFilter,
      limit,
    ],
    queryFn: () =>
      fetchDecisionsList({
        ...(dateRange
          ? { date_from: dateRange.from, date_to: dateRange.to }
          : { month: monthParam }),
        verdict: verdictFilter === 'all' ? '' : verdictFilter,
        category: categoryFilter === 'all' ? '' : categoryFilter,
        limit,
        offset: 0,
      }),
    enabled: hasToken,
    staleTime: 15_000,
  });

  useEffect(() => {
    const err = decisionsQuery.error;
    if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
      handleSessionExpired();
    }
  }, [decisionsQuery.error, handleSessionExpired]);

  const rows = useMemo(() => {
    const items = decisionsQuery.data?.items ?? [];
    if (outcomeFilter === 'all') return items;
    return items.filter((item) => item.outcome === outcomeFilter);
  }, [decisionsQuery.data?.items, outcomeFilter]);

  useEffect(() => {
    if (!targetIdParam || !decisionsQuery.data?.items?.length) return;
    const match = decisionsQuery.data.items.find((r) => r.id === targetIdParam);
    if (match) {
      setSelectedRow(match);
    }
  }, [targetIdParam, decisionsQuery.data?.items]);

  const serverTotal = decisionsQuery.data?.total ?? rows.length;
  const hasFilters =
    verdictFilter !== 'all' || categoryFilter !== 'all' || outcomeFilter !== 'all';

  const handleClearFilters = () => {
    setVerdictFilter('all');
    setCategoryFilter('all');
    setOutcomeFilter('all');
    syncUrlParams({ verdict: 'all', category: 'all', outcome: 'all' });
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadDecisionsCsv({
        ...(dateRange
          ? { date_from: dateRange.from, date_to: dateRange.to }
          : { month: monthParam }),
        verdict: verdictFilter === 'all' ? '' : verdictFilter,
        category: categoryFilter === 'all' ? '' : categoryFilter,
      });
      toast.success('Downloaded your check history CSV.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error(err instanceof Error ? err.message : 'Could not export CSV.');
    } finally {
      setExporting(false);
    }
  };

  const handleOutcomeChange = async (id: string, outcome: SpendOutcome) => {
    setBusyId(id);
    try {
      const res = await submitOutcomeFeedback(id, outcome);
      if (selectedRow?.id === id) {
        setSelectedRow({ ...selectedRow, outcome: res.outcome });
      }
      await queryClient.invalidateQueries({ queryKey: ['decisions'] });
      await queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
      toast.success('Updated decision outcome.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error('Could not save outcome.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await removeDecision(id);
      if (selectedRow?.id === id) setSelectedRow(null);
      await queryClient.invalidateQueries({ queryKey: ['decisions'] });
      await queryClient.invalidateQueries({ queryKey: ['overview-summary'] });
      await queryClient.invalidateQueries({ queryKey: ['monthly-insights'] });
      toast.success('Check deleted from history.');
    } catch (err) {
      if (err instanceof APIError && err.status === 404) {
        await queryClient.invalidateQueries({ queryKey: ['decisions'] });
        setSelectedRow(null);
        return;
      }
      toast.error(err instanceof Error ? err.message : 'Could not delete check.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageShell
      title="Check history"
      subtitle="Filter saved checks by month, verdict, category, or outcome, inspect rules, or export CSV."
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
                syncUrlParams({ range: null, monthStr: toMonthParam(y, m) });
              }}
            />
            <DateRangePicker
              value={dateRange}
              onChange={(nextRange) => {
                setDateRange(nextRange);
                syncUrlParams({ range: nextRange });
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleExportCsv}
              disabled={exporting}
              className="glass min-h-[44px] rounded-[12px]"
            >
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </Button>
          </div>
        ) : undefined
      }
    >
      {!mounted ? (
        <Skeleton variant="panel" className="h-72" />
      ) : !hasToken ? (
        <div className="glass rounded-[20px] p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-semibold font-display text-foreground">
            Sign in to view your history
          </h2>
          <p className="text-sm text-muted-foreground max-w-lg">
            Your checked spends, chosen outcomes, and CSV exports are private to your account.
          </p>
          <Button asChild className="btn-primary min-h-[44px] rounded-[12px] px-5">
            <Link href="/login?next=/history">
              <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
              Sign in
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Glass Filter Bar */}
          <div className="glass rounded-[18px] p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                value={verdictFilter}
                onValueChange={(v) => {
                  const next = v as 'all' | Decision;
                  setVerdictFilter(next);
                  syncUrlParams({ verdict: next });
                }}
              >
                <SelectTrigger aria-label="Filter by verdict" className="h-11 rounded-[10px]">
                  <SelectValue placeholder="All verdicts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All verdicts</SelectItem>
                  <SelectItem value="ALLOW">Looks fine</SelectItem>
                  <SelectItem value="WARN">Think twice</SelectItem>
                  <SelectItem value="REFLECT">Pause and reconsider</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={categoryFilter}
                onValueChange={(v) => {
                  const next = v as 'all' | Category;
                  setCategoryFilter(next);
                  syncUrlParams({ category: next });
                }}
              >
                <SelectTrigger aria-label="Filter by category" className="h-11 rounded-[10px]">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {CANONICAL_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {CATEGORY_META[cat].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={outcomeFilter}
                onValueChange={(v) => {
                  const next = v as 'all' | ApiOutcome;
                  setOutcomeFilter(next);
                  syncUrlParams({ outcome: next });
                }}
              >
                <SelectTrigger aria-label="Filter by outcome" className="h-11 rounded-[10px]">
                  <SelectValue placeholder="All outcomes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All outcomes</SelectItem>
                  <SelectItem value="skipped">Skipped</SelectItem>
                  <SelectItem value="delayed">Waiting</SelectItem>
                  <SelectItem value="purchased">Bought it</SelectItem>
                  <SelectItem value="undecided">Still deciding</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
              <div className="flex items-center gap-2">
                <HistoryIcon className="h-3.5 w-3.5 text-[var(--clarity)]" aria-hidden="true" />
                <span>
                  Showing {formatNumberIN(rows.length)} of {formatNumberIN(serverTotal)} check
                  {serverTotal === 1 ? '' : 's'}
                </span>
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 text-brand-text font-medium hover:underline"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {decisionsQuery.isLoading ? (
            <Skeleton variant="panel" className="h-72" />
          ) : decisionsQuery.error ? (
            <ErrorState
              message={
                decisionsQuery.error instanceof Error
                  ? decisionsQuery.error.message
                  : 'Could not load history.'
              }
              onRetry={() => decisionsQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <EmptyState
              illustration="slabs"
              title="No checks match this view"
              description="Try clearing a filter, stepping to another month, or running a new check."
              actionLabel="Check a spend"
              actionHref="/check"
            />
          ) : (
            <Reveal className="space-y-4">
              {/* Desktop sticky-header table */}
              <div className="hidden md:block glass rounded-[20px] overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-card/90 backdrop-blur-md border-b border-line text-xs font-medium text-muted-foreground">
                    <tr>
                      <th scope="col" className="py-3.5 pl-5 pr-3">
                        Verdict
                      </th>
                      <th scope="col" className="py-3.5 px-3">
                        Amount
                      </th>
                      <th scope="col" className="py-3.5 px-3">
                        Category
                      </th>
                      <th scope="col" className="py-3.5 px-3">
                        Choice
                      </th>
                      <th scope="col" className="py-3.5 px-3">
                        Checked
                      </th>
                      <th scope="col" className="py-3.5 pl-3 pr-5 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70 text-sm">
                    {rows.map((row) => {
                      const verdict = (row.verdict as Decision) || 'WARN';
                      const catLabel =
                        CATEGORY_META[row.category as Category]?.label ?? row.category;
                      const outcomeLabel = formatOutcomeLabel(row.outcome) || 'Pending';
                      return (
                        <tr
                          key={row.id}
                          className={[
                            'even:bg-sunken/30 transition-colors',
                            VERDICT_EDGE[verdict],
                          ].join(' ')}
                        >
                          <td className="py-4 pl-5 pr-3">
                            <VerdictBadge verdict={verdict} size="sm" />
                          </td>
                          <td className="py-4 px-3 font-semibold text-foreground tabular-nums">
                            {formatINR(row.amount)}
                          </td>
                          <td className="py-4 px-3 text-muted-foreground">{catLabel}</td>
                          <td className="py-4 px-3 text-muted-foreground">{outcomeLabel}</td>
                          <td className="py-4 px-3 text-xs text-muted-foreground tabular-nums">
                            <div>
                              Checked {formatDateShort(row.created_at)} ({formatRelative(row.created_at)})
                            </div>
                            {row.planned_date && row.planned_date !== row.created_at.slice(0, 10) && (
                              <div className="text-[11px] text-brand-text">
                                Planned {formatDateShortIN(row.planned_date)}
                              </div>
                            )}
                          </td>
                          <td className="py-4 pl-3 pr-5 text-right">
                            <div className="inline-flex items-center gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setConfirmSheetDelete(false);
                                    setSelectedRow(row);
                                  }}
                                  className="min-h-[36px] rounded-[12px] bg-card"
                                >
                                  <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                                  Inspect
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label="Delete check"
                                  disabled={busyId === row.id}
                                  onClick={() => handleDelete(row.id)}
                                  className="min-h-[36px] min-w-[36px] rounded-[12px] text-[var(--reflect)] hover:text-[var(--reflect)]"
                                >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden space-y-3">
                {rows.map((row) => {
                  const verdict = (row.verdict as Decision) || 'WARN';
                  const catLabel =
                    CATEGORY_META[row.category as Category]?.label ?? row.category;
                  const outcomeLabel = formatOutcomeLabel(row.outcome);
                  return (
                    <div
                      key={row.id}
                      className={[
                        'glass rounded-[20px] p-5 flex flex-col gap-3',
                        VERDICT_EDGE[verdict],
                      ].join(' ')}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <VerdictBadge verdict={verdict} size="sm" />
                          <div className="space-y-0.5 min-w-0">
                            <p className="text-sm font-semibold text-foreground tabular-nums flex flex-wrap items-baseline gap-x-2">
                              <span>{formatINR(row.amount)}</span>
                              <span className="font-normal text-xs text-muted-foreground">
                                {catLabel}
                              </span>
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              Checked {formatDateShort(row.created_at)} ({formatRelative(row.created_at)})
                            </p>
                            {row.planned_date && row.planned_date !== row.created_at.slice(0, 10) && (
                              <p className="text-xs text-brand-text tabular-nums">
                                Planned {formatDateShortIN(row.planned_date)}
                              </p>
                            )}
                            {outcomeLabel && (
                              <p className="text-xs text-muted-foreground">
                                Choice: {outcomeLabel}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setConfirmSheetDelete(false);
                            setSelectedRow(row);
                          }}
                          className="min-h-[38px] rounded-[10px] bg-card"
                        >
                          <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                          Inspect
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Delete check"
                          disabled={busyId === row.id}
                          onClick={() => handleDelete(row.id)}
                          className="min-h-[38px] min-w-[38px] rounded-[10px] text-[var(--reflect)] hover:text-[var(--reflect)]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {serverTotal > rows.length && outcomeFilter === 'all' && (
                <div className="flex justify-center pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLimit((prev) => prev + 50)}
                    className="glass min-h-[42px] rounded-[12px] px-5"
                  >
                    Load older checks ({formatNumberIN(serverTotal - rows.length)} remaining)
                  </Button>
                </div>
              )}
            </Reveal>
          )}
        </div>
      )}

      <Sheet open={Boolean(selectedRow)} onOpenChange={(open) => !open && setSelectedRow(null)}>
        <SheetContent className="sm:max-w-md clar-scroll-contain overflow-y-auto">
          {selectedRow && (
            <>
              <SheetHeader>
                <SheetTitle className="tabular-nums flex flex-wrap items-baseline gap-x-2">
                  <span>{formatINR(selectedRow.amount)}</span>
                  <span className="text-sm font-normal text-muted-foreground">
                    {CATEGORY_META[selectedRow.category as Category]?.label ??
                      selectedRow.category}
                  </span>
                </SheetTitle>
                <SheetDescription>
                  Checked {formatDateShort(selectedRow.created_at)}
                  {selectedRow.planned_date
                    ? ` · Planned ${formatDateShortIN(selectedRow.planned_date)}`
                    : ''}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 py-4">
                <VerdictBadge verdict={selectedRow.verdict as Decision} size="md" />
                <ReasonList reasons={selectedRow.reasons} defaultOpen />
                <OutcomePicker
                  value={apiToSpendOutcome(selectedRow.outcome)}
                  saving={busyId === selectedRow.id}
                  onSelect={(next) => handleOutcomeChange(selectedRow.id, next)}
                />
                {confirmSheetDelete ? (
                  <div className="rounded-xl border border-[var(--reflect-line)] bg-[var(--reflect-bg)] p-3 space-y-2.5">
                    <p className="text-xs font-medium text-[var(--reflect)]">
                      Remove this check from history?
                    </p>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === selectedRow.id}
                        onClick={() => {
                          setConfirmSheetDelete(false);
                          void handleDelete(selectedRow.id);
                        }}
                        className="flex-1 h-9 rounded-lg bg-[var(--reflect)] text-white hover:opacity-90"
                      >
                        Confirm delete
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmSheetDelete(false)}
                        className="h-9 rounded-lg bg-card"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busyId === selectedRow.id}
                    onClick={() => setConfirmSheetDelete(true)}
                    className="w-full min-h-[40px] rounded-[10px] text-[var(--reflect)] hover:text-[var(--reflect)]"
                  >
                    <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                    Delete from history
                  </Button>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </PageShell>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <PageShell
          title="Check history"
          subtitle="Filter saved checks by month, verdict, category, or outcome."
        >
          <Skeleton variant="panel" className="h-72" />
        </PageShell>
      }
    >
      <HistoryContent />
    </Suspense>
  );
}
