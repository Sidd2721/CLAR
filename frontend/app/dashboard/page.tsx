'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Plus,
  CheckCircle2,
  AlertTriangle,
  PauseCircle,
  TrendingUp,
  Calendar,
  Target,
  LogIn,
  Wallet,
} from 'lucide-react';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

import { Navbar } from '@/components/clar/navbar';
import { Loader } from '@/components/clar/loader';
import { ErrorDisplay } from '@/components/clar/error-display';
import {
  GOAL_STORAGE_KEY,
  OUTCOMES_STORAGE_KEY,
  type StoredGoal,
  type StoredOutcomeRecord,
} from '@/components/clar/decision-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

import {
  APIError,
  getDecisions,
  getToken,
  type Decision,
  type DecisionLogEntry,
} from '@/lib/api/client';
import { useBenchmarks } from '@/lib/benchmarks/use-benchmarks';

const decisionIcons: Record<Decision, typeof CheckCircle2> = {
  ALLOW: CheckCircle2,
  WARN: AlertTriangle,
  REFLECT: PauseCircle,
};

const decisionColors: Record<Decision, string> = {
  ALLOW: '#16A34A',
  WARN: '#D97706',
  REFLECT: '#DC2626',
};

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function DashboardPage() {
  const [decisions, setDecisions] = useState<DecisionLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);

  const [outcomes, setOutcomes] = useState<StoredOutcomeRecord[]>([]);
  const [goalTitle, setGoalTitle] = useState('Laptop');
  const [goalTarget, setGoalTarget] = useState('60000');
  const [goalMonthly, setGoalMonthly] = useState('5000');
  const [goalSavedMsg, setGoalSavedMsg] = useState<string | null>(null);

  const loadData = () => {
    if (!getToken()) {
      setLoggedOut(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setLoggedOut(false);

    getDecisions()
      .then((rows) => setDecisions(rows))
      .catch((err) => {
        if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
          setLoggedOut(true);
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();

    if (typeof window !== 'undefined') {
      try {
        const rawOutcomes = localStorage.getItem(OUTCOMES_STORAGE_KEY);
        if (rawOutcomes) setOutcomes(JSON.parse(rawOutcomes));
      } catch {
        // ignore
      }
      try {
        const rawGoal = localStorage.getItem(GOAL_STORAGE_KEY);
        if (rawGoal) {
          const parsed = JSON.parse(rawGoal) as StoredGoal;
          if (parsed.title) setGoalTitle(parsed.title);
          if (parsed.targetAmount) setGoalTarget(String(parsed.targetAmount));
          if (parsed.monthlyContribution) setGoalMonthly(String(parsed.monthlyContribution));
        }
      } catch {
        // ignore
      }
    }
  }, []);

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = Number(goalTarget);
    const monthlyContribution = Number(goalMonthly);
    if (!goalTitle.trim() || targetAmount <= 0 || monthlyContribution <= 0) {
      return;
    }
    const goal: StoredGoal = {
      title: goalTitle.trim(),
      targetAmount,
      monthlyContribution,
    };
    localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(goal));
    setGoalSavedMsg(`Goal "${goal.title}" saved for alignment checks.`);
    setTimeout(() => setGoalSavedMsg(null), 3000);
  };

  const total = decisions.length;
  const allow = decisions.filter((d) => d.decision === 'ALLOW').length;
  const warn = decisions.filter((d) => d.decision === 'WARN').length;
  const reflect = decisions.filter((d) => d.decision === 'REFLECT').length;

  const mindfulRate =
    total > 0 ? Math.round(((warn + reflect) / total) * 100) : 0;

  const totalEvaluatedAmount = useMemo(
    () => decisions.reduce((acc, d) => acc + Number(d.amount || 0), 0),
    [decisions]
  );

  const reportedPurchasedAmount = useMemo(
    () =>
      outcomes
        .filter((o) => o.outcome === 'Purchased')
        .reduce((acc, o) => acc + Number(o.amount || 0), 0),
    [outcomes]
  );

  const reportedSkippedOrDelayedAmount = useMemo(
    () =>
      outcomes
        .filter((o) => o.outcome === 'Skip' || o.outcome === 'Delayed')
        .reduce((acc, o) => acc + Number(o.amount || 0), 0),
    [outcomes]
  );

  const chartData = useMemo(
    () => [
      { name: 'ALLOW', value: allow },
      { name: 'WARN', value: warn },
      { name: 'REFLECT', value: reflect },
    ],
    [allow, warn, reflect]
  );

  const outcomeChartData = useMemo(
    () => [
      { name: 'Evaluated', amount: totalEvaluatedAmount },
      { name: 'Reported Spent', amount: reportedPurchasedAmount },
      { name: 'Skipped / Delayed', amount: reportedSkippedOrDelayedAmount },
    ],
    [totalEvaluatedAmount, reportedPurchasedAmount, reportedSkippedOrDelayedAmount]
  );

  const latestDecisionAmount = decisions.length > 0 ? decisions[0].amount : null;
  const { data: benchmarks, loading: benchmarksLoading, error: benchmarksError } =
    useBenchmarks(latestDecisionAmount);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Awareness Dashboard
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Money evaluated vs. what you reported spending or delaying.
              </p>
            </div>
            <Link href="/app">
              <Button size="sm" className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" />
                Check New Spend
              </Button>
            </Link>
          </div>

          {loggedOut ? (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Sign in to view your Dashboard</CardTitle>
                <CardDescription>
                  Your evaluated decisions and awareness summary are private to your account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/login">
                  <Button>
                    <LogIn className="mr-2 h-4 w-4" />
                    Sign In
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : loading ? (
            <div className="py-16">
              <Loader size="lg" text="Loading your dashboard…" />
            </div>
          ) : error ? (
            <ErrorDisplay message={error} onRetry={loadData} />
          ) : (
            <>
              {/* Top Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  icon={Calendar}
                  value={total}
                  label="Decisions Checked"
                />
                <StatCard
                  icon={Wallet}
                  value={formatCurrency(totalEvaluatedAmount)}
                  label="Money Evaluated"
                />
                <StatCard
                  icon={CheckCircle2}
                  value={formatCurrency(reportedPurchasedAmount)}
                  label="Reported Purchased"
                />
                <StatCard
                  icon={TrendingUp}
                  value={formatCurrency(reportedSkippedOrDelayedAmount)}
                  label="Reported Skipped / Delayed"
                  hint={`${mindfulRate}% WARN/REFLECT rate`}
                />
              </div>

              {total === 0 ? (
                <Card className="border border-border">
                  <CardHeader>
                    <CardTitle>No decisions evaluated yet</CardTitle>
                    <CardDescription>
                      Run your first spending check to see verdict breakdowns and charts.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Link href="/app">
                      <Button>Check Your First Spend</Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <>
                  {/* Charts: Single column on phones, 2 columns on md+ */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="border border-border">
                      <CardHeader>
                        <CardTitle className="text-base">Verdict Breakdown</CardTitle>
                        <CardDescription>ALLOW, WARN, and REFLECT counts</CardDescription>
                      </CardHeader>
                      <CardContent className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData}>
                            <XAxis dataKey="name" />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                              {chartData.map((d) => (
                                <Cell
                                  key={d.name}
                                  fill={decisionColors[d.name as Decision]}
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    <Card className="border border-border">
                      <CardHeader>
                        <CardTitle className="text-base">
                          Evaluated vs. Reported Outcomes (₹)
                        </CardTitle>
                        <CardDescription>
                          Only counts outcomes you explicitly recorded
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={outcomeChartData}>
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="amount" fill="#0D9488" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Donut + Benchmarks */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="border border-border">
                      <CardHeader>
                        <CardTitle className="text-base">Decision Share</CardTitle>
                      </CardHeader>
                      <CardContent className="h-60">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={chartData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={52}
                              outerRadius={88}
                              isAnimationActive={false}
                            >
                              {chartData.map((d) => (
                                <Cell
                                  key={d.name}
                                  fill={decisionColors[d.name as Decision]}
                                />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    <Card className="border border-border">
                      <CardHeader>
                        <CardTitle className="text-base">Latest Benchmark Context</CardTitle>
                        <CardDescription>
                          For your most recent evaluated amount
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {benchmarksLoading ? (
                          <p className="text-sm text-muted-foreground">Loading benchmarks…</p>
                        ) : benchmarksError ? (
                          <p className="text-sm text-muted-foreground">
                            Benchmark provider is offline. Your decision history is unaffected.
                          </p>
                        ) : benchmarks ? (
                          <ul className="space-y-2 text-sm">
                            {benchmarks.fd && <li>FD: {benchmarks.fd}</li>}
                            {benchmarks.gold && <li>Gold: {benchmarks.gold}</li>}
                            {benchmarks.festival && <li>Context: {benchmarks.festival}</li>}
                            {benchmarks.time && <li>Time: {benchmarks.time}</li>}
                          </ul>
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            No benchmark data available.
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Recent Decisions */}
                  <Card className="border border-border">
                    <CardHeader>
                      <CardTitle className="text-base">Recent Evaluations</CardTitle>
                    </CardHeader>
                    <CardContent className="divide-y divide-border">
                      {decisions.slice(0, 6).map((d) => {
                        const Icon = decisionIcons[d.decision];
                        return (
                          <div
                            key={d.id}
                            className="flex items-center justify-between py-3 gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <Icon
                                className="h-5 w-5 shrink-0"
                                style={{ color: decisionColors[d.decision] }}
                              />
                              <div>
                                <p className="font-medium font-mono text-sm">
                                  {formatCurrency(d.amount)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {d.category} · {formatDate(d.created_at)}
                                </p>
                              </div>
                            </div>
                            <Badge variant="outline">{d.decision}</Badge>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                </>
              )}

              {/* Create / Update Goal */}
              <Card className="border border-border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Target className="h-4 w-4 text-accent" />
                    Active Savings Goal (For Alignment Checks)
                  </CardTitle>
                  <CardDescription>
                    Set a goal so your Decision Card shows how many months a purchase moves it back.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={handleSaveGoal}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="goal-title">Goal Name</Label>
                      <Input
                        id="goal-title"
                        value={goalTitle}
                        onChange={(e) => setGoalTitle(e.target.value)}
                        placeholder="Laptop"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="goal-target">Target (₹)</Label>
                      <Input
                        id="goal-target"
                        type="number"
                        min="1"
                        value={goalTarget}
                        onChange={(e) => setGoalTarget(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="goal-monthly">Monthly Saving (₹)</Label>
                      <Input
                        id="goal-monthly"
                        type="number"
                        min="1"
                        value={goalMonthly}
                        onChange={(e) => setGoalMonthly(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      Save Goal
                    </Button>
                  </form>
                  {goalSavedMsg && (
                    <p className="text-xs text-[var(--verdict-allow)] mt-2 font-medium">
                      {goalSavedMsg}
                    </p>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function StatCard({
  icon: Icon,
  value,
  label,
  hint,
}: {
  icon: typeof Calendar;
  value: string | number;
  label: string;
  hint?: string;
}) {
  return (
    <Card className="border border-border clar-card-hover clar-fade-up">
      <CardContent className="pt-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-accent/15 flex items-center justify-center shrink-0">
            <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-bold font-mono truncate">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
            {hint && <p className="text-[11px] text-muted-foreground mt-0.5">{hint}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
