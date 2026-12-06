'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { LogIn, Calendar } from 'lucide-react';

import { Navbar } from '@/components/clar/navbar';
import { Loader } from '@/components/clar/loader';
import { ErrorDisplay } from '@/components/clar/error-display';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  APIError,
  getMonthlyInsights,
  getToken,
  type MonthlyInsights,
} from '@/lib/api/client';

const BAR_COLORS: Record<string, string> = {
  Allow: '#16A34A',
  Warn: '#D97706',
  Reflect: '#DC2626',
};

export default function InsightsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState<MonthlyInsights | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);

  const load = async () => {
    if (!getToken()) {
      setLoggedOut(true);
      return;
    }
    setLoggedOut(false);
    setLoading(true);
    setError(null);
    try {
      const res = await getMonthlyInsights(year, month);
      setData(res);
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        setLoggedOut(true);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load insights');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (getToken()) {
      load();
    } else {
      setLoggedOut(true);
    }
  }, []);

  const chartData = data
    ? [
        { name: 'Allow', value: data.allow },
        { name: 'Warn', value: data.warn },
        { name: 'Reflect', value: data.reflect },
      ]
    : [];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Monthly Insights
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Review your monthly decision distribution and mindful pause rate.
            </p>
          </div>

          {loggedOut ? (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Sign in to view Insights</CardTitle>
                <CardDescription>
                  Monthly insights are scoped to your authenticated account.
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
          ) : (
            <>
              <Card className="border border-border">
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div className="space-y-1.5">
                      <Label htmlFor="insights-year">Year</Label>
                      <Input
                        id="insights-year"
                        type="number"
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        min="2020"
                        max="2100"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="insights-month">Month (1–12)</Label>
                      <Input
                        id="insights-month"
                        type="number"
                        value={month}
                        onChange={(e) => setMonth(Number(e.target.value))}
                        min="1"
                        max="12"
                      />
                    </div>
                    <Button onClick={load} disabled={loading} className="w-full">
                      <Calendar className="mr-2 h-4 w-4" />
                      View Month
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {loading && (
                <div className="py-10">
                  <Loader size="md" text="Loading monthly insights…" />
                </div>
              )}

              {error && <ErrorDisplay message={error} onRetry={load} />}

              {data && !loading && (
                <div className="grid grid-cols-1 gap-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Card className="border border-border">
                      <CardHeader className="pb-2">
                        <CardDescription>Total Decisions Evaluated</CardDescription>
                        <CardTitle className="text-3xl font-mono">{data.total}</CardTitle>
                      </CardHeader>
                    </Card>
                    <Card className="border border-border">
                      <CardHeader className="pb-2">
                        <CardDescription>Mindful Pause Rate (WARN + REFLECT)</CardDescription>
                        <CardTitle className="text-3xl font-mono text-accent">
                          {data.mindful_rate}%
                        </CardTitle>
                      </CardHeader>
                    </Card>
                  </div>

                  {data.total === 0 ? (
                    <Card className="border border-border">
                      <CardContent className="pt-6 text-sm text-muted-foreground">
                        No decisions recorded for {year}-{String(month).padStart(2, '0')}.
                      </CardContent>
                    </Card>
                  ) : (
                    <Card className="border border-border">
                      <CardHeader>
                        <CardTitle className="text-base">
                          Verdict Distribution ({year}-{String(month).padStart(2, '0')})
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData}>
                            <XAxis dataKey="name" />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                              {chartData.map((entry) => (
                                <Cell
                                  key={entry.name}
                                  fill={BAR_COLORS[entry.name] || '#0D9488'}
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
