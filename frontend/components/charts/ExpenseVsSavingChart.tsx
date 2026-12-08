'use client';

import { useId, useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useReducedMotion } from 'motion/react';
import { useFxConfig } from '@/lib/motion';
import { formatINR, formatPct } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  ChartFrame,
  GlassTip,
  useChartTokens,
} from '@/components/clar/chart-frame';

export interface ExpenseVsSavingChartProps {
  expense: number;
  saving: number;
  title?: string;
  height?: number;
  className?: string;
}

export function ExpenseVsSavingChart({
  expense,
  saving,
  title = 'Expenses vs savings',
  height = 236,
  className,
}: ExpenseVsSavingChartProps) {
  const uid = useId().replace(/:/g, '');
  const tokens = useChartTokens();
  const { isOff, isLite } = useFxConfig();
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const safeExpense = Number.isFinite(expense) && expense > 0 ? expense : 0;
  const safeSaving = Number.isFinite(saving) && saving > 0 ? saving : 0;
  const total = safeExpense + safeSaving;
  const shouldAnimate = !isOff && !prefersReducedMotion;

  // Categorical chart tokens (never verdict hues)
  const data = useMemo(
    () => [
      {
        name: 'Expenses',
        value: safeExpense,
        color: tokens.chart1,
        gradId: `expGrad-${uid}`,
      },
      {
        name: 'Savings',
        value: safeSaving,
        color: tokens.chart3,
        gradId: `savGrad-${uid}`,
      },
    ],
    [safeExpense, safeSaving, tokens.chart1, tokens.chart3, uid]
  );

  const expensePct = total > 0 ? (safeExpense / total) * 100 : 0;
  const savingPct = total > 0 ? (safeSaving / total) * 100 : 0;

  const summary =
    total > 0
      ? `Expenses: ${formatINR(safeExpense)} (${formatPct(expensePct)}), Savings: ${formatINR(safeSaving)} (${formatPct(savingPct)}).`
      : 'No expense or saving values recorded yet.';

  const tableRows =
    total > 0
      ? [
          {
            id: 'expenses',
            cells: ['Expenses', formatINR(safeExpense), formatPct(expensePct)],
          },
          {
            id: 'savings',
            cells: ['Savings', formatINR(safeSaving), formatPct(savingPct)],
          },
        ]
      : [];

  return (
    <ChartFrame
      title={title}
      accessibleSummary={summary}
      height={height}
      isEmpty={total === 0}
      emptyMessage="No data yet"
      tableColumns={['Category', 'Amount', 'Share']}
      tableRows={tableRows}
      tableCaption="Expenses versus savings breakdown"
      className={className}
      footer={
        total > 0 ? (
          <div
            className="flex flex-wrap items-center justify-center gap-3"
            role="group"
            aria-label="Inspect expenses and savings breakdown"
          >
            {data.map((item, idx) => {
              const pct = total > 0 ? (item.value / total) * 100 : 0;
              const isFocused = activeIndex === idx;
              return (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={isFocused}
                  onClick={() => setActiveIndex(isFocused ? null : idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onBlur={() => setActiveIndex(null)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs clar-num tabular-nums transition-colors min-h-[28px]',
                    isFocused
                      ? 'border-[var(--brand-btn)] bg-[var(--brand-50)] text-ink font-semibold'
                      : 'border-[var(--hairline)] bg-[var(--panel)] text-ink-2 hover:border-[var(--brand-b)]'
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span>{item.name}:</span>
                  <span className="font-semibold text-ink">{formatINR(item.value)}</span>
                  <span className="text-ink-2">({formatPct(pct)})</span>
                </button>
              );
            })}
          </div>
        ) : undefined
      }
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={height}>
        <PieChart>
          <defs>
            <linearGradient id={`expGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={tokens.chart1} stopOpacity={0.95} />
              <stop offset="100%" stopColor={tokens.brandA} stopOpacity={0.85} />
            </linearGradient>
            <linearGradient id={`savGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={tokens.chart3} stopOpacity={0.95} />
              <stop offset="100%" stopColor={tokens.brandC} stopOpacity={0.88} />
            </linearGradient>
          </defs>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={56}
            outerRadius={84}
            paddingAngle={4}
            stroke="var(--panel)"
            strokeWidth={2}
            isAnimationActive={shouldAnimate}
            animationBegin={0}
            animationDuration={shouldAnimate ? (isLite ? 150 : 280) : 0}
          >
            {data.map((entry, index) => (
              <Cell
                key={entry.name}
                fill={`url(#${entry.gradId})`}
                fillOpacity={activeIndex === null || activeIndex === index ? 1 : 0.45}
                aria-label={`${entry.name}: ${formatINR(entry.value)}`}
              />
            ))}
          </Pie>
          <Tooltip content={<GlassTip formatValue={(v) => formatINR(Number(v))} />} />
        </PieChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
