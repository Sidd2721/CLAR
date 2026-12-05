'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Brain,
  Plus,
  CheckCircle2,
  AlertTriangle,
  PauseCircle,
  TrendingUp,
  Calendar,
  ArrowLeft,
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

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

import type { Decision, DecisionLogEntry } from '@/lib/api/client';
import { getDecisions } from '@/lib/api/client';
import { useBenchmarks } from '@/lib/benchmarks/use-benchmarks';

/* -------------------- AAA MAPPINGS -------------------- */

const decisionIcons: Record<Decision, typeof CheckCircle2> = {
  ALLOW: CheckCircle2,
  WARN: AlertTriangle,
  REFLECT: PauseCircle,
};

const decisionLabels: Record<Decision, string> = {
  ALLOW: 'Confident Allocation',
  WARN: 'Questionable Allocation',
  REFLECT: 'High-Cost Allocation',
};

const decisionColors: Record<Decision, string> = {
  ALLOW: '#16a34a',
  WARN: '#f59e0b',
  REFLECT: '#0ea5e9',
};

const categoryLabels: Record<string, string> = {
  food: 'Food & Dining',
  transport: 'Transportation',
  shopping: 'Shopping',
  entertainment: 'Entertainment',
  utilities: 'Utilities & Bills',
  health: 'Health & Wellness',
  other: 'Other',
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
    minimumFractionDigits: 0,
  }).format(amount);
}

/* -------------------- PAGE -------------------- */

export default function DashboardPage() {
  const [decisions, setDecisions] = useState<DecisionLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDecisions()
      .then(setDecisions)
      .finally(() => setLoading(false));
  }, []);

  /* -------------------- STATS -------------------- */

  const total = decisions.length;
  const allow = decisions.filter(d => d.decision === 'ALLOW').length;
  const warn = decisions.filter(d => d.decision === 'WARN').length;
  const reflect = decisions.filter(d => d.decision === 'REFLECT').length;

  const alignmentScore =
    total > 0 ? Math.round(((total - allow) / total) * 100) : 0;

  const chartData = useMemo(
    () => [
      { name: 'ALLOW', value: allow },
      { name: 'WARN', value: warn },
      { name: 'REFLECT', value: reflect },
    ],
    [allow, warn, reflect]
  );

  /* -------------------- AAA BENCHMARK SOURCE -------------------- */
  const latestDecisionAmount =
    decisions.length > 0 ? decisions[0].amount : null;

  const {
    data: benchmarks,
    loading: benchmarksLoading,
  } = useBenchmarks(latestDecisionAmount);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-semibold">CLAR</span>
          </Link>
          <Link href="/app">
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              New Decision
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Simulator
          </Link>

          <h1 className="text-2xl font-semibold mb-2">
            Your Awareness Dashboard
          </h1>
          <p className="text-muted-foreground mb-8">
            A reflection of how you allocated your energy.
          </p>

          {/* STATS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <StatCard icon={Calendar} value={total} label="Total Allocations" />
            <StatCard
              icon={CheckCircle2}
              value={allow}
              label="Confident Allocations"
              iconBg="bg-emerald-100"
              iconColor="text-emerald-600"
            />
            <StatCard
              icon={TrendingUp}
              value={`${alignmentScore}%`}
              label="Alignment Score"
              iconBg="bg-sky-100"
              iconColor="text-sky-600"
            />
          </div>

          {/* BAR */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Allocation Pattern</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis
                    dataKey="name"
                    tickFormatter={v => decisionLabels[v as Decision]}
                  />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value">
                    {chartData.map(d => (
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

          {/* DONUT */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Energy Allocation</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    innerRadius={60}
                    outerRadius={100}
                  >
                    {chartData.map(d => (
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

          {/* ✅ AAA BENCHMARK SECTION (THIS WAS MISSING) */}
          {benchmarks && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>What This Could Become</CardTitle>
                <CardDescription>
                  Interpreting your latest allocation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {benchmarks.fd && <li>🏦 {benchmarks.fd}</li>}
                  {benchmarks.gold && <li>🪙 {benchmarks.gold}</li>}
                  {benchmarks.festival && <li>🎉 {benchmarks.festival}</li>}
                  {benchmarks.time && <li>⏳ {benchmarks.time}</li>}
                </ul>
                {benchmarksLoading && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Calculating benchmarks…
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* RECENT */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Allocations</CardTitle>
            </CardHeader>
            <CardContent>
              {decisions.slice(0, 5).map(d => {
                const Icon = decisionIcons[d.decision];
                return (
                  <div
                    key={d.id}
                    className="flex justify-between items-center py-3 border-b"
                  >
                    <div className="flex items-center gap-3">
                      <Icon />
                      <div>
                        <p className="font-medium">
                          {formatCurrency(d.amount)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(d.created_at)}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm">
                      {decisionLabels[d.decision]}
                    </span>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <p className="text-sm text-muted-foreground text-center mt-10">
            Today, you treated money as future potential.
          </p>
        </div>
      </main>
    </div>
  );
}

/* -------------------- Stat Card -------------------- */

function StatCard({
  icon: Icon,
  value,
  label,
  iconBg = 'bg-slate-100',
  iconColor = 'text-slate-600',
}: {
  icon: typeof Calendar;
  value: string | number;
  label: string;
  iconBg?: string;
  iconColor?: string;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-4">
          <div
            className={cn(
              'w-12 h-12 rounded-full flex items-center justify-center',
              iconBg
            )}
          >
            <Icon className={cn('h-6 w-6', iconColor)} />
          </div>
          <div>
            <p className="text-2xl font-semibold">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
