'use client';

import { Suspense, useCallback, useEffect, useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Download, Eye, History as HistoryIcon, LogIn, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

import { PageShell, Reveal } from '@/components/page-shell';
import { MonthStepper, toMonthParam } from '@/components/clar/month-stepper';
import { DateRangePicker, type DateRangeValue } from '@/components/clar/date-range-picker';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { ReasonList } from '@/components/clar/reason-list';
import { OutcomePicker } from '@/components/clar/outcome-picker';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Loader } from '@/components/clar/loader';
import { ProgressBar } from '@/components/clar/progress-bar';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { Skeleton } from '@/components/clar/skeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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
  getDecisionById,
  getToken,
  type ApiOutcome,
  type Category,
  type Decision,
  type DecisionItemResponse,
} from '@/lib/api/client';
import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { formatDateShortIN, isValidISODate } from '@/lib/dates';
import {
  CANONICAL_CATEGORIES,
  CATEGORY_META,
  formatDateShort,
  formatINR,
  formatNumberIN,
  formatRelative,
} from '@/lib/format';
import { cn } from '@/lib/utils';

type DecisionRow = DecisionItemResponse;

const VERDICT_EDGE: Record<Decision, string> = {
  ALLOW: 'border-l-[3px] border-l-[var(--verdict-allow)]',
  WARN: 'border-l-[3px] border-l-[var(--verdict-warn)]',
  REFLECT: 'border-l-[3px] border-l-[var(--verdict-reflect)]',
};

const VERDICT_CHIPS: Array<{ value: 'all' | Decision; label: string }> = [
  { value: 'all', label: 'All verdicts' },
  { value: 'ALLOW', label: 'Looks fine' },
  { value: 'WARN', label: 'Think twice' },
  { value: 'REFLECT', label: 'Pause and reconsider' },
];

const OUTCOME_CHIPS: Array<{ value: 'all' | ApiOutcome; label: string }> = [
  { value: 'all', label: 'All outcomes' },
  { value: 'skipped', label: 'Skipped' },
  { value: 'delayed', label: 'Waiting' },
  { value: 'purchased', label: 'Bought it' },
  { value: 'undecided', label: 'Still deciding' },
];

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

function LiquidFilterChips<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
}: {
  ariaLabel: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
}) {
  const groupId = useId();
  const { fx } = useFxConfig();
  const transition = getMotionTransition('liquid', fx);

  return (
    <LayoutGroup id={groupId}>
      <div
        role="group"
        aria-label={ariaLabel}
        className="flex flex-wrap items-center gap-1.5"
      >
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                'relative inline-flex items-center min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                active
                  ? 'text-[var(--ink)] font-semibold border border-[var(--brand-btn)]'
                  : 'text-[var(--ink-2)] border border-[var(--hairline)] bg-[var(--panel)] hover:text-[var(--ink)] hover:border-[var(--brand-text)]/50'
              )}
            >
              {active && (
                <motion.span
                  layoutId={fx === 'off' ? undefined : `${groupId}-pill`}
                  transition={transition}
                  className="absolute inset-0 rounded-full bg-[var(--brand-50)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

function DeleteDecisionDialog({
  row,
  busy,
  onConfirm,
  trigger,
}: {
  row: DecisionRow;
  busy: boolean;
  onConfirm: () => Promise<void>;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete check from history</DialogTitle>
          <DialogDescription>
            Remove this {formatINR(row.amount)} check from your saved history. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="min-h-[42px] rounded-[12px]">
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            loading={busy}
            loadingLabel="Deleting check"
            onClick={async () => {
              await onConfirm();
              setOpen(false);
            }}
            className="min-h-[42px]"
          >
            Delete check
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HistoryContent() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isSignedIn, handleSessionExpired } = useSession();
  const { fx } = useFxConfig();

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
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    document.title = 'Check history — CLAR';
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

  const rawItems = useMemo(() => decisionsQuery.data?.items ?? [], [decisionsQuery.data?.items]);

  const rows = useMemo(() => {
    if (outcomeFilter === 'all') return rawItems;
    return rawItems.filter((item) => item.outcome === outcomeFilter);
  }, [rawItems, outcomeFilter]);

  useEffect(() => {
    if (!targetIdParam || !hasToken) return;
    const match = rawItems.find((r) => r.id === targetIdParam);
    if (match) {
      setSelectedRow(match);
      return;
    }
    let active = true;
    getDecisionById(targetIdParam)
      .then((item) => {
        if (active && item) setSelectedRow(item);
      })
      .catch(() => {
        // Ignore if ID is not found
      });
    return () => {
      active = false;
    };
  }, [targetIdParam, rawItems, hasToken]);

  // Strictly use API uncapped total (never items.length)
  const apiTotal =
    typeof decisionsQuery.data?.total === 'number' ? decisionsQuery.data.total : 0;
  const loadedCount = rawItems.length;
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
    setExportProgress(35);
    try {
      const progressTimer = window.setInterval(() => {
        setExportProgress((prev) => (prev < 85 ? prev + 15 : prev));
      }, 150);
      await downloadDecisionsCsv({
        ...(dateRange
          ? { date_from: dateRange.from, date_to: dateRange.to }
          : { month: monthParam }),
        verdict: verdictFilter === 'all' ? '' : verdictFilter,
        category: categoryFilter === 'all' ? '' : categoryFilter,
      });
      window.clearInterval(progressTimer);
      setExportProgress(100);
      toast.success('Exported check history CSV.');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        handleSessionExpired();
        return;
      }
      toast.error(err instanceof Error ? err.message : 'Could not export CSV.');
    } finally {
      window.setTimeout(() => {
        setExporting(false);
        setExportProgress(0);
      }, 250);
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
      await queryClient.invalidateQueries({ queryKey: ['monthly-insights'] });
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

  const transition = getMotionTransition('liquid', fx);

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
          <LiquidButton
            type="button"
            liquidTone="surface"
            onClick={handleExportCsv}
            loading={exporting}
            loadingLabel="Exporting CSV"
            className="min-h-[44px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </LiquidButton>
        </div>
      )}

      {exporting && (
        <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--panel)] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Loader size="sm" text="Preparing CSV export..." />
            <span className="text-xs text-[var(--ink-2)] clar-num tabular-nums">
              {exportProgress}%
            </span>
          </div>
          <ProgressBar value={exportProgress} max={100} label="CSV export progress" />
        </div>
      )}

      {!mounted ? (
        <Skeleton variant="panel" className="h-72" />
      ) : !hasToken ? (
        <Card tier="raised">
          <CardContent className="pt-2 space-y-4">
            <h2 className="text-xl font-semibold font-display text-[var(--ink)]">
              Sign in to view your history
            </h2>
            <p className="text-sm text-[var(--ink-2)] max-w-lg">
              Your checked spends, chosen outcomes, and CSV exports are private to your account.
            </p>
            <LiquidButton asChild className="min-h-[44px] px-5">
              <Link href="/login?next=/history">
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign in
              </Link>
            </LiquidButton>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Liquid Filter Bar */}
          <Card tier="panel" className="py-4">
            <CardContent className="space-y-4 px-4 sm:px-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <LiquidFilterChips
                  ariaLabel="Filter by verdict"
                  options={VERDICT_CHIPS}
                  value={verdictFilter}
                  onChange={(next) => {
                    setVerdictFilter(next);
                    syncUrlParams({ verdict: next });
                  }}
                />

                <div className="w-full sm:w-[220px] shrink-0">
                  <Select
                    value={categoryFilter}
                    onValueChange={(v) => {
                      const next = v as 'all' | Category;
                      setCategoryFilter(next);
                      syncUrlParams({ category: next });
                    }}
                  >
                    <SelectTrigger aria-label="Filter by category" className="h-10 rounded-[10px]">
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
                </div>
              </div>

              <LiquidFilterChips
                ariaLabel="Filter by outcome"
                options={OUTCOME_CHIPS}
                value={outcomeFilter}
                onChange={(next) => {
                  setOutcomeFilter(next);
                  syncUrlParams({ outcome: next });
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--hairline)] text-xs text-[var(--ink-2)] clar-num tabular-nums">
                <div className="flex items-center gap-2">
                  <HistoryIcon className="h-3.5 w-3.5 text-[var(--brand-text)]" aria-hidden="true" />
                  <span>
                    {outcomeFilter === 'all'
                      ? `Showing ${formatNumberIN(rows.length)} of ${formatNumberIN(apiTotal)} check${apiTotal === 1 ? '' : 's'}`
                      : `Showing ${formatNumberIN(rows.length)} matching outcome (from ${formatNumberIN(apiTotal)} total check${apiTotal === 1 ? '' : 's'})`}
                  </span>
                </div>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex items-center gap-1 text-[var(--brand-text)] font-medium hover:underline"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    Clear filters
                  </button>
                )}
              </div>
            </CardContent>
          </Card>

          {decisionsQuery.isLoading ? (
            <Skeleton variant="panel" className="h-72" />
          ) : decisionsQuery.error ? (
            <ErrorState
              error={decisionsQuery.error}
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
            <Reveal>
              <LayoutGroup id="clar-history-detail-transition">
                <div className="space-y-4">
                  {/* Shared-element inline expanded detail card */}
                  <AnimatePresence initial={false}>
                    {selectedRow && (
                      <motion.section
                        key={`detail-${selectedRow.id}`}
                        layoutId={fx !== 'off' ? `history-item-${selectedRow.id}` : undefined}
                        transition={transition}
                        aria-label="Selected check details"
                        className={cn(
                          'raised gborder rounded-[20px] p-5 sm:p-6 space-y-5',
                          VERDICT_EDGE[(selectedRow.verdict as Decision) || 'WARN']
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <VerdictBadge verdict={selectedRow.verdict as Decision} size="md" />
                              <h2 className="font-display text-xl font-bold text-[var(--ink)] clar-num tabular-nums">
                                {formatINR(selectedRow.amount)}
                              </h2>
                              <span className="text-sm text-[var(--ink-2)]">
                                {CATEGORY_META[selectedRow.category as Category]?.label ??
                                  selectedRow.category}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--ink-2)] clar-num tabular-nums">
                              Checked {formatDateShort(selectedRow.created_at)} ({formatRelative(selectedRow.created_at)})
                              {selectedRow.planned_date
                                ? ` · Planned ${formatDateShortIN(selectedRow.planned_date)}`
                                : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <DeleteDecisionDialog
                              row={selectedRow}
                              busy={busyId === selectedRow.id}
                              onConfirm={() => handleDelete(selectedRow.id)}
                              trigger={
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="min-h-[38px] rounded-[10px] text-[var(--verdict-reflect)] hover:text-[var(--verdict-reflect)]"
                                >
                                  <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                                  Delete
                                </Button>
                              }
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedRow(null)}
                              aria-label="Close check details"
                              className="min-h-[38px] rounded-[10px]"
                            >
                              <X className="mr-1 h-4 w-4" aria-hidden="true" />
                              Close
                            </Button>
                          </div>
                        </div>

                        <ReasonList reasons={selectedRow.reasons} defaultOpen />

                        <OutcomePicker
                          value={apiToSpendOutcome(selectedRow.outcome)}
                          saving={busyId === selectedRow.id}
                          onSelect={(next) => handleOutcomeChange(selectedRow.id, next)}
                        />
                      </motion.section>
                    )}
                  </AnimatePresence>

                  {/* Decision rows (with .clar-row-hover and shared layoutId on visible first 12 rows) */}
                  <div className="space-y-2.5">
                    {rows.map((row, idx) => {
                      const verdict = (row.verdict as Decision) || 'WARN';
                      const catLabel =
                        CATEGORY_META[row.category as Category]?.label ?? row.category;
                      const outcomeLabel = formatOutcomeLabel(row.outcome) || 'Pending';
                      const isSelected = selectedRow?.id === row.id;

                      if (isSelected) return null;

                      const canLayoutAnimate = fx !== 'off' && idx < 12;

                      return (
                        <motion.div
                          key={row.id}
                          layoutId={canLayoutAnimate ? `history-item-${row.id}` : undefined}
                          transition={transition}
                          className={cn(
                            'clar-row-hover rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors',
                            VERDICT_EDGE[verdict]
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedRow(row)}
                            className="flex-1 min-w-0 text-left flex flex-wrap items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] rounded-[10px]"
                          >
                            <VerdictBadge verdict={verdict} size="sm" />
                            <div className="min-w-0 space-y-0.5">
                              <p className="text-sm font-semibold text-[var(--ink)] clar-num tabular-nums flex flex-wrap items-baseline gap-x-2">
                                <span>{formatINR(row.amount)}</span>
                                <span className="font-normal text-xs text-[var(--ink-2)]">
                                  {catLabel}
                                </span>
                                <span className="font-normal text-xs text-[var(--ink-3)]">
                                  · {outcomeLabel}
                                </span>
                              </p>
                              <p className="text-xs text-[var(--ink-2)] clar-num tabular-nums">
                                Checked {formatDateShort(row.created_at)} ({formatRelative(row.created_at)})
                                {row.planned_date && row.planned_date !== row.created_at.slice(0, 10)
                                  ? ` · Planned ${formatDateShortIN(row.planned_date)}`
                                  : ''}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center justify-end gap-2 shrink-0">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedRow(row)}
                              className="min-h-[38px] rounded-[10px]"
                            >
                              <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                              Inspect
                            </Button>
                            <DeleteDecisionDialog
                              row={row}
                              busy={busyId === row.id}
                              onConfirm={() => handleDelete(row.id)}
                              trigger={
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Delete ${formatINR(row.amount)} check`}
                                  disabled={busyId === row.id}
                                  className="min-h-[38px] min-w-[38px] rounded-[10px] text-[var(--verdict-reflect)] hover:text-[var(--verdict-reflect)]"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </Button>
                              }
                            />
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {apiTotal > loadedCount && (
                    <div className="flex justify-center pt-2">
                      <LiquidButton
                        type="button"
                        liquidTone="surface"
                        onClick={() => setLimit((prev) => prev + 50)}
                        className="min-h-[42px] px-5"
                      >
                        Load older checks ({formatNumberIN(apiTotal - loadedCount)} remaining)
                      </LiquidButton>
                    </div>
                  )}
                </div>
              </LayoutGroup>
            </Reveal>
          )}
        </div>
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <PageShell
      title="Check history"
      subtitle="Filter saved checks by month, verdict, category, or outcome, inspect rules, or export CSV."
    >
      <Suspense fallback={<Skeleton variant="panel" className="h-72" />}>
        <HistoryContent />
      </Suspense>
    </PageShell>
  );
}
