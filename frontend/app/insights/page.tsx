'use client';

import { useState } from 'react';
import { getMonthlyInsights } from '@/lib/api/client';
import { Button } from '@/components/ui/button';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function InsightsPage() {
  const [year, setYear] = useState(2025);
  const [month, setMonth] = useState(1);
  const [data, setData] = useState<any>(null);

  const load = async () => {
    const res = await getMonthlyInsights(year, month);
    setData(res);
  };

  const chartData = data
    ? [
        { name: 'Allow', value: data.allow },
        { name: 'Warn', value: data.warn },
        { name: 'Reflect', value: data.reflect },
      ]
    : [];

  return (
    <div className="p-8 max-w-xl mx-auto space-y-6">
      <h1 className="text-xl font-semibold">Monthly Insights</h1>

      {/* Controls */}
      <div className="flex gap-2">
        <input
          type="number"
          value={year}
          onChange={(e) => setYear(+e.target.value)}
          className="border p-2 w-24"
        />
        <input
          type="number"
          value={month}
          onChange={(e) => setMonth(+e.target.value)}
          className="border p-2 w-20"
        />
        <Button onClick={load}>View</Button>
      </div>

      {/* Numbers */}
      {data && (
        <div className="border rounded p-4 space-y-1">
          <p>Total decisions: {data.total}</p>
          <p>Mindful rate: {data.mindful_rate}%</p>
        </div>
      )}

      {/* GRAPH */}
      {data && (
        <div className="border rounded p-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#2563eb" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
