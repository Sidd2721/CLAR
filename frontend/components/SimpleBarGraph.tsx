'use client';

import { useId, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReducedMotion } from 'motion/react';
import { useFxConfig } from '@/lib/motion';
import { formatNumberIN } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  ChartFrame,
  GlassTip,
  LiquidChartCursor,
  useChartTokens,
} from '@/components/clar/chart-frame';

interface SimpleBarGraphProps {
  data: Record<string, number>;
  title?: string;
  description?: string;
  formatValue?: (n: number) => string;
  height?: number;
  className?: string;
}

export default function SimpleBarGraph({
  data,
  title = 'Breakdown',
  description,
  formatValue = (n) => formatNumberIN(n),
  height = 230,
  className,
}: SimpleBarGraphProps) {
  const uid = useId().replace(/:/g, '');
  const barGradId = `simpleBarGrad-${uid}`;
  const tokens = useChartTokens();
  const { isOff, isLite } = useFxConfig();
  const prefersReducedMotion = useReducedMotion();
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const entries = useMemo(
    () =>
      Object.entries(data ?? {}).map(([key, value]) => ({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        rawKey: key,
        value: Number.isFinite(value) ? value : 0,
      })),
    [data]
  );

  const summary =
    entries.length > 0
      ? entries.map((e) => `${e.name}: ${formatValue(e.value)}`).join(', ')
      : 'No data recorded yet.';

  const tableRows = entries.map((e) => ({
    id: e.rawKey,
    cells: [e.name, formatValue(e.value)],
  }));

  // Spec 6.8: <= 40ms stagger capped at 12 bars; instant when reduced motion or fx off.
  const animateBars = !isOff && !prefersReducedMotion;
  const maxStaggerMs = Math.min(entries.length, 12) * 30;
  const barAnimDuration = isLite ? 150 : Math.min(340, 200 + maxStaggerMs);

  return (
    <ChartFrame
      title={title}
      description={description}
      accessibleSummary={summary}
      height={height}
      isEmpty={entries.length === 0}
      emptyMessage="No data to chart yet."
      tableColumns={['Item', 'Value']}
      tableRows={tableRows}
      tableCaption={`${title} data table`}
      className={className}
      footer={
        entries.length > 0 ? (
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Inspect chart values by keyboard"
          >
            {entries.map((entry) => {
              const active = focusedKey === entry.rawKey;
              return (
                <button
                  key={entry.rawKey}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFocusedKey(active ? null : entry.rawKey)}
                  onFocus={() => setFocusedKey(entry.rawKey)}
                  onBlur={() => setFocusedKey(null)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs clar-num tabular-nums transition-colors min-h-[28px]',
                    active
                      ? 'border-[var(--brand-btn)] bg-[var(--brand-50)] text-ink font-semibold'
                      : 'border-[var(--hairline)] bg-[var(--panel)] text-ink-2 hover:border-[var(--brand-b)]'
                  )}
                >
                  <span>{entry.name}:</span>
                  <span className="font-semibold text-ink">{formatValue(entry.value)}</span>
                </button>
              );
            })}
          </div>
        ) : undefined
      }
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={height}>
        <BarChart data={entries} margin={{ top: 14, right: 12, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id={barGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tokens.brandB} stopOpacity={0.95} />
              <stop offset="100%" stopColor={tokens.chart1} stopOpacity={0.92} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={tokens.hairline} strokeOpacity={0.6} />
          <XAxis
            dataKey="name"
            tick={{ fill: tokens.ink2, fontSize: 12 }}
            axisLine={{ stroke: tokens.hairline }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: tokens.ink2, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={42}
          />
          <Tooltip
            cursor={<LiquidChartCursor color={tokens.brandB} />}
            content={<GlassTip formatValue={(v) => formatValue(Number(v))} />}
          />
          <Bar
            dataKey="value"
            radius={[8, 8, 2, 2]}
            maxBarSize={56}
            isAnimationActive={animateBars}
            animationBegin={0}
            animationDuration={animateBars ? barAnimDuration : 0}
          >
            {entries.map((entry, idx) => (
              <Cell
                key={entry.rawKey}
                fill={`url(#${barGradId})`}
                fillOpacity={
                  focusedKey === null || focusedKey === entry.rawKey ? 1 : 0.42
                }
                style={
                  animateBars && idx < 12
                    ? { transitionDelay: `${idx * 40}ms` }
                    : undefined
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
