'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, History as HistoryIcon, LogIn, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { MonthStepper, toMonthParam } from '@/components/clar/month-stepper';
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
  formatRelative,
} from '@/lib/format';

type DecisionRow = DecisionItemResponse;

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

export default function HistoryPage() {
  const queryClient = useQueryClient();
  const { isSignedIn, handleSessionExpired } = useSession();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [verdictFilter, setVerdictFilter] = useState<'all' | Decision>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Category>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | ApiOutcome>('all');
  const [mounted, setMounted] = useState(false);

  const [selectedRow, setSelectedRow] = useState<DecisionRow | null>(null);
  const [exporting, setExporting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasToken = mounted && (isSignedIn || Boolean(getToken()));
  const monthParam = toMonthParam(year, month);

  const decisionsQuery = useQuery({
    queryKey: ['decisions', 'history', monthParam, verdictFilter, categoryFilter],
    queryFn: () =>
      fetchDecisionsList({
        month: monthParam,
        verdict: verdictFilter === 'all' ? '' : verdictFilter,
        category: categoryFilter === 'all' ? '' : categoryFilter,
        limit: 50,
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

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadDecisionsCsv();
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
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-24 md:pb-12">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <HistoryIcon className="h-6 w-6 text-[var(--clarity)] shrink-0" aria-hidden="true" />
                <h1 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
                  Check history
                </h1>
              </div>
              <p className="text-base text-muted-foreground">
                Filter saved checks by month, verdict, category, or outcome, or export CSV.
              </p>
            </div>

            {hasToken && (
              <div className="flex flex-wrap items-center gap-3">
                <MonthStepper
                  year={year}
                  month={month}
                  onChange={(y, m) => {
                    setYear(y);
                    setMonth(m);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportCsv}
                  disabled={exporting}
                  className="min-h-[44px] rounded-[10px] bg-card"
                >
                  <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                  {exporting ? 'Exporting...' : 'Export CSV'}
                </Button>
              </div>
            )}
          </header>

          {!mounted ? (
            <Skeleton variant="panel" className="h-72" />
          ) : !hasToken ? (
            <div className="rounded-[16px] border border-border bg-card p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-semibold font-display text-foreground">
                Sign in to view your history
              </h2>
              <p className="text-sm text-muted-foreground max-w-lg">
                Your checked spends, chosen outcomes, and CSV exports are private to your account.
              </p>
              <Button asChild className="min-h-[44px] rounded-[10px]">
                <Link href="/login?next=/history">
                  <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                  Sign in
                </Link>
              </Button>
            </div>
          ) : (
            <>
              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-[16px] border border-border bg-card p-4">
                <Select
                  value={verdictFilter}
                  onValueChange={(v) => setVerdictFilter(v as 'all' | Decision)}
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
                  onValueChange={(v) => setCategoryFilter(v as 'all' | Category)}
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
                  onValueChange={(v) => setOutcomeFilter(v as 'all' | ApiOutcome)}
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
                  title="No checks match this view"
                  description="Try clearing a filter, stepping to another month, or running a new check."
                  actionLabel="Check a spend"
                  actionHref="/check"
                />
              ) : (
                <div className="rounded-[16px] border border-border bg-card overflow-hidden">
                  <ul className="divide-y divide-border">
                    {rows.map((row) => {
                      const catLabel =
                        CATEGORY_META[row.category as Category]?.label ?? row.category;
                      const outcomeLabel = formatOutcomeLabel(row.outcome);
                      return (
                        <li
                          key={row.id}
                          className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <VerdictBadge verdict={row.verdict as Decision} size="sm" />
                            <div className="space-y-0.5 min-w-0">
                              <p className="text-sm font-semibold text-foreground tabular-nums">
                                {formatINR(row.amount)} ·{' '}
                                <span className="font-normal text-muted-foreground">
                                  {catLabel}
                                </span>
                              </p>
                              <p className="text-xs text-muted-foreground tabular-nums">
                                {formatDateShort(row.created_at)} ({formatRelative(row.created_at)})
                                {outcomeLabel ? ` · Choice: ${outcomeLabel}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedRow(row)}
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
                              className="min-h-[38px] min-w-[38px] rounded-[10px] text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Sheet open={Boolean(selectedRow)} onOpenChange={(open) => !open && setSelectedRow(null)}>
        <SheetContent className="sm:max-w-md clar-scroll-contain overflow-y-auto">
          {selectedRow && (
            <>
              <SheetHeader>
                <SheetTitle className="tabular-nums">
                  {formatINR(selectedRow.amount)} ·{' '}
                  {CATEGORY_META[selectedRow.category as Category]?.label ?? selectedRow.category}
                </SheetTitle>
                <SheetDescription>
                  Checked {formatDateShort(selectedRow.created_at)}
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
                <Button
                  type="button"
                  variant="outline"
                  disabled={busyId === selectedRow.id}
                  onClick={() => handleDelete(selectedRow.id)}
                  className="w-full min-h-[40px] rounded-[10px] text-destructive hover:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Delete check
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <BottomBar />
    </div>
  );
}
