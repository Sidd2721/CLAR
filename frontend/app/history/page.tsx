'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  History as HistoryIcon,
  LogIn,
  PauseCircle,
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  API_BASE_URL,
  getToken,
  type Decision,
} from '@/lib/api/client';
import { CATEGORIES, CATEGORY_LABELS } from '@/lib/utils/constants';
import {
  formatCurrency,
  formatDateTime,
  formatRelativeTime,
} from '@/lib/utils/formatters';

interface HistoryDecisionRow {
  id: string;
  amount: number;
  category: string;
  decision: Decision;
  outcome?: string | null;
  reasons?: string[];
  created_at: string;
  work_hours?: number | null;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function VerdictBadge({ decision }: { decision: Decision }) {
  if (decision === 'ALLOW') {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-[var(--verdict-allow-border)] bg-[var(--verdict-allow-bg)] text-[var(--verdict-allow)]"
      >
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        ALLOW
      </Badge>
    );
  }
  if (decision === 'WARN') {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-[var(--verdict-warn-border)] bg-[var(--verdict-warn-bg)] text-[var(--verdict-warn)]"
      >
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        WARN
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="gap-1 border-[var(--verdict-reflect-border)] bg-[var(--verdict-reflect-bg)] text-[var(--verdict-reflect)]"
    >
      <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
      REFLECT
    </Badge>
  );
}

export default function HistoryPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-12

  const [verdictFilter, setVerdictFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<string>('all');

  const [mounted, setMounted] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const [rows, setRows] = useState<HistoryDecisionRow[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedRow, setSelectedRow] = useState<HistoryDecisionRow | null>(
    null
  );

  const buildQueryParams = useCallback(() => {
    const params = new URLSearchParams();
    params.set('year', String(year));
    params.set('month', String(month));
    if (verdictFilter !== 'all') params.set('decision', verdictFilter);
    if (categoryFilter !== 'all') params.set('category', categoryFilter);
    if (outcomeFilter !== 'all') params.set('outcome', outcomeFilter);
    return params.toString();
  }, [year, month, verdictFilter, categoryFilter, outcomeFilter]);

  const loadDecisions = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      setLoading(false);
      return;
    }

    setLoggedOut(false);
    setLoading(true);
    setError(null);

    try {
      const qs = buildQueryParams();
      const res = await fetch(`${API_BASE_URL}/decisions?${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (res.status === 401 || res.status === 403) {
        setLoggedOut(true);
        return;
      }
      if (!res.ok) {
        throw new Error('Failed to load decision history.');
      }

      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load decision history.'
      );
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    setMounted(true);
    loadDecisions();
  }, [loadDecisions]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (verdictFilter !== 'all' && row.decision !== verdictFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && row.category !== categoryFilter) {
        return false;
      }
      if (outcomeFilter !== 'all') {
        const normalized = row.outcome ? row.outcome.toLowerCase() : 'unrecorded';
        if (normalized !== outcomeFilter) return false;
      }
      return true;
    });
  }, [rows, verdictFilter, categoryFilter, outcomeFilter]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleOutcomeChange = async (id: string, nextValue: string) => {
    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      return;
    }
    const outcomePayload = nextValue === 'unrecorded' ? null : nextValue;
    setUpdatingId(id);

    // Optimistic update
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, outcome: outcomePayload } : r))
    );
    if (selectedRow?.id === id) {
      setSelectedRow((prev) =>
        prev ? { ...prev, outcome: outcomePayload } : prev
      );
    }

    try {
      await fetch(`${API_BASE_URL}/decisions/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ outcome: outcomePayload }),
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = async () => {
    const token = getToken();
    if (!token) {
      setLoggedOut(true);
      return;
    }
    setExporting(true);
    setExportError(null);
    try {
      const qs = buildQueryParams();
      const res = await fetch(`${API_BASE_URL}/decisions/export?${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        setLoggedOut(true);
        return;
      }
      if (!res.ok) {
        throw new Error('Could not export CSV right now.');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clar-decisions-${year}-${String(month).padStart(2, '0')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Could not export CSV.'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Decision History
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Review past spending checks, update outcomes, or export your log.
              </p>
            </div>
            {!loggedOut && (
              <Button
                variant="outline"
                onClick={handleExportCsv}
                disabled={exporting}
                className="gap-2 self-start sm:self-auto"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {exporting ? 'Exporting...' : 'Export CSV'}
              </Button>
            )}
          </div>

          {exportError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
            >
              {exportError}
            </div>
          )}

          {!mounted || loading ? (
            <Card className="border border-border">
              <CardHeader>
                <Skeleton className="h-8 w-64" />
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </CardContent>
            </Card>
          ) : loggedOut ? (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Sign in to view History</CardTitle>
                <CardDescription>
                  Your decision history is private to your account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/login">
                  <Button className="gap-2">
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Sign In
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* MonthStepper & Filters */}
              <Card className="border border-border shadow-sm">
                <CardContent className="pt-6 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* MonthStepper */}
                    <div
                      className="inline-flex items-center gap-2 self-start"
                      role="group"
                      aria-label="Month navigation"
                    >
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        onClick={handlePrevMonth}
                        aria-label="Previous month"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="min-w-[140px] text-center text-sm font-semibold">
                        {MONTH_NAMES[month - 1]} {year}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        onClick={handleNextMonth}
                        aria-label="Next month"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* Filters */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 md:max-w-xl">
                      <Select
                        value={verdictFilter}
                        onValueChange={setVerdictFilter}
                      >
                        <SelectTrigger aria-label="Filter by verdict">
                          <SelectValue placeholder="Verdict" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All verdicts</SelectItem>
                          <SelectItem value="ALLOW">ALLOW</SelectItem>
                          <SelectItem value="WARN">WARN</SelectItem>
                          <SelectItem value="REFLECT">REFLECT</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select
                        value={categoryFilter}
                        onValueChange={setCategoryFilter}
                      >
                        <SelectTrigger aria-label="Filter by category">
                          <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All categories</SelectItem>
                          {CATEGORIES.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Select
                        value={outcomeFilter}
                        onValueChange={setOutcomeFilter}
                      >
                        <SelectTrigger aria-label="Filter by outcome">
                          <SelectValue placeholder="Outcome" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All outcomes</SelectItem>
                          <SelectItem value="proceeded">Proceeded</SelectItem>
                          <SelectItem value="delayed">Delayed</SelectItem>
                          <SelectItem value="skipped">Skipped</SelectItem>
                          <SelectItem value="unrecorded">
                            Not recorded
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {error ? (
                <ErrorDisplay message={error} onRetry={loadDecisions} />
              ) : filteredRows.length === 0 ? (
                <Card className="border border-dashed border-border">
                  <CardContent className="py-12 text-center space-y-3">
                    <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                      <HistoryIcon
                        className="h-6 w-6 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                    <h2 className="text-lg font-semibold">
                      No checks found
                    </h2>
                    <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                      No spending checks match this month and filter selection.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <>
                  {/* Desktop Table */}
                  <Card className="hidden md:block border border-border shadow-sm overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Verdict</TableHead>
                          <TableHead>Outcome</TableHead>
                          <TableHead className="text-right">Details</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredRows.map((row) => {
                          const outcomeValue = row.outcome
                            ? row.outcome.toLowerCase()
                            : 'unrecorded';
                          return (
                            <TableRow key={row.id}>
                              <TableCell>
                                <span
                                  title={formatDateTime(row.created_at)}
                                  className="text-sm text-muted-foreground cursor-help"
                                >
                                  {formatRelativeTime(row.created_at)}
                                </span>
                              </TableCell>
                              <TableCell className="font-mono font-semibold">
                                {formatCurrency(row.amount)}
                              </TableCell>
                              <TableCell className="text-sm">
                                {CATEGORY_LABELS[row.category] ?? row.category}
                              </TableCell>
                              <TableCell>
                                <VerdictBadge decision={row.decision} />
                              </TableCell>
                              <TableCell>
                                <Select
                                  value={outcomeValue}
                                  disabled={updatingId === row.id}
                                  onValueChange={(val) =>
                                    handleOutcomeChange(row.id, val)
                                  }
                                >
                                  <SelectTrigger
                                    className="w-[140px] h-8 text-xs"
                                    aria-label={`Outcome for ${formatCurrency(
                                      row.amount
                                    )}`}
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="unrecorded">
                                      Not recorded
                                    </SelectItem>
                                    <SelectItem value="proceeded">
                                      Proceeded
                                    </SelectItem>
                                    <SelectItem value="delayed">
                                      Delayed
                                    </SelectItem>
                                    <SelectItem value="skipped">
                                      Skipped
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedRow(row)}
                                  className="gap-1.5"
                                >
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  View reasons
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </Card>

                  {/* Mobile Stacked Rows */}
                  <div className="md:hidden space-y-3">
                    {filteredRows.map((row) => {
                      const outcomeValue = row.outcome
                        ? row.outcome.toLowerCase()
                        : 'unrecorded';
                      return (
                        <Card key={row.id} className="border border-border">
                          <CardContent className="pt-4 space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-mono text-lg font-bold">
                                  {formatCurrency(row.amount)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {CATEGORY_LABELS[row.category] ??
                                    row.category}{' '}
                                  ·{' '}
                                  <span title={formatDateTime(row.created_at)}>
                                    {formatRelativeTime(row.created_at)}
                                  </span>
                                </div>
                              </div>
                              <VerdictBadge decision={row.decision} />
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                              <Select
                                value={outcomeValue}
                                disabled={updatingId === row.id}
                                onValueChange={(val) =>
                                  handleOutcomeChange(row.id, val)
                                }
                              >
                                <SelectTrigger
                                  className="w-[140px] h-8 text-xs"
                                  aria-label={`Outcome for ${formatCurrency(
                                    row.amount
                                  )}`}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="unrecorded">
                                    Not recorded
                                  </SelectItem>
                                  <SelectItem value="proceeded">
                                    Proceeded
                                  </SelectItem>
                                  <SelectItem value="delayed">
                                    Delayed
                                  </SelectItem>
                                  <SelectItem value="skipped">
                                    Skipped
                                  </SelectItem>
                                </SelectContent>
                              </Select>

                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedRow(row)}
                                className="gap-1.5"
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                View reasons
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </main>

      {/* View Reasons Sheet */}
      <Sheet
        open={Boolean(selectedRow)}
        onOpenChange={(open) => {
          if (!open) setSelectedRow(null);
        }}
      >
        <SheetContent side="right" className="overflow-y-auto">
          {selectedRow && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <VerdictBadge decision={selectedRow.decision} />
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(selectedRow.created_at)}
                  </span>
                </div>
                <SheetTitle className="font-mono text-2xl pt-1">
                  {formatCurrency(selectedRow.amount)}
                </SheetTitle>
                <SheetDescription>
                  {CATEGORY_LABELS[selectedRow.category] ?? selectedRow.category}
                </SheetDescription>
              </SheetHeader>

              <div className="px-4 py-4 space-y-5">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Reasons</h3>
                  {selectedRow.reasons && selectedRow.reasons.length > 0 ? (
                    <ul className="space-y-2.5">
                      {selectedRow.reasons.map((reason, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm leading-relaxed"
                        >
                          <CheckCircle2
                            className="h-4 w-4 text-accent shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      This check was evaluated deterministically based on your
                      income, category, and goal posture at the time.
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-3 border-t border-border">
                  <h3 className="text-sm font-semibold">Outcome</h3>
                  <Select
                    value={
                      selectedRow.outcome
                        ? selectedRow.outcome.toLowerCase()
                        : 'unrecorded'
                    }
                    onValueChange={(val) =>
                      handleOutcomeChange(selectedRow.id, val)
                    }
                  >
                    <SelectTrigger aria-label="Update decision outcome">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unrecorded">Not recorded</SelectItem>
                      <SelectItem value="proceeded">Proceeded</SelectItem>
                      <SelectItem value="delayed">Delayed</SelectItem>
                      <SelectItem value="skipped">Skipped</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <p className="text-xs text-muted-foreground">
                  These reasons come directly from our deterministic engine. The
                  final choice is always yours.
                </p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
