'use client';

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface ChartData {
  name: string;
  value: number;
}

const COLORS = ['#ef4444', '#22c55e']; // red = expense, green = saving

export function ExpenseVsSavingChart({
  expense,
  saving,
}: {
  expense: number;
  saving: number;
}) {
  const data: ChartData[] = [
    { name: 'Expenses', value: expense },
    { name: 'Savings', value: saving },
  ];

  const total = expense + saving;

  if (total === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        No data yet
      </p>
    );
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={5}
          >
            {data.map((_, index) => (
              <Cell key={index} fill={COLORS[index]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>

      <div className="flex justify-center gap-6 mt-4 text-sm">
        <LegendItem label="Expenses" color="bg-red-500" />
        <LegendItem label="Savings" color="bg-green-500" />
      </div>
    </div>
  );
  
}

function LegendItem({ label, color }: { label: string; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`w-3 h-3 rounded-full ${color}`} />
      {label}
    </div>
  );
}
