'use client';

import { useId, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReducedMotion } from 'motion/react';
import { useFxConfig } from '@/lib/motion';
import type { AlternativesMetrics } from '@/lib/api/client';
import { formatINR, formatNumberIN } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  ChartFrame,
  GlassTip,
  LiquidChartCursor,
  useChartTokens,
} from './chart-frame';
import { SourceNote } from './source-note';

export interface FdCurveProps {
  amount: number;
  fd?: AlternativesMetrics['fd'] | null;
  annualRate?: number;
  title?: string;
  height?: number;
  compact?: boolean;
  className?: string;
}

interface FdPoint {
  year: number;
  label: string;
  maturity: number;
  gain: number;
  isMilestone: boolean;
}

function quarterlyMaturity(principal: number, rate: number, years: number): number {
  if (years <= 0) return principal;
  return Math.round(principal * Math.pow(1 + rate / 4, 4 * years) * 100) / 100;
}

export function FdCurve({
  amount,
  fd,
  annualRate = 0.065,
  title = 'Fixed deposit growth illustration',
  height = 210,
  compact = false,
  className,
}: FdCurveProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `fdAreaGrad-${uid}`;
  const tokens = useChartTokens();
  const { isOff } = useFxConfig();
  const prefersReducedMotion = useReducedMotion();
  const [focusedYear, setFocusedYear] = useState<number | null>(null);

  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const rate = fd?.['1y']?.rate ?? annualRate;

  const data = useMemo<FdPoint[]>(() => {
    if (safeAmount <= 0) return [];
    const years = [0, 1, 2, 3, 4, 5];
    return years.map((yr) => {
      let maturity = safeAmount;
      if (yr === 1 && fd?.['1y']?.maturity != null) {
        maturity = Number(fd['1y'].maturity);
      } else if (yr === 3 && fd?.['3y']?.maturity != null) {
        maturity = Number(fd['3y'].maturity);
      } else if (yr === 5 && fd?.['5y']?.maturity != null) {
        maturity = Number(fd['5y'].maturity);
      } else {
        maturity = quarterlyMaturity(safeAmount, rate, yr);
      }
      return {
        year: yr,
        label: yr === 0 ? 'Today' : `${yr}y`,
        maturity,
        gain: Math.max(0, Math.round((maturity - safeAmount) * 100) / 100),
        isMilestone: yr === 1 || yr === 3 || yr === 5,
      };
    });
  }, [safeAmount, fd, rate]);

  const ratePct = formatNumberIN(rate * 100, { maximumFractionDigits: 2 });
  const milestones = data.filter((d) => d.isMilestone);
  const selectedPoint =
    data.find((d) => d.year === focusedYear) ??
    data.find((d) => d.year === 3) ??
    data[data.length - 1];

  const summary =
    milestones.length > 0
      ? `Illustrative FD growth on ${formatINR(safeAmount)} at ${ratePct}% p.a. quarterly compounding: ${milestones
          .map((m) => `${m.label} ${formatINR(m.maturity, { decimals: 2 })}`)
          .join(', ')}.`
      : 'Enter a positive amount to illustrate fixed deposit compounding.';

  const tableRows = data.map((d) => ({
    id: String(d.year),
    cells: [
      d.label,
      formatINR(d.maturity, { decimals: d.year === 0 ? 0 : 2 }),
      d.year === 0 ? '₹0' : `+${formatINR(d.gain, { decimals: 2 })}`,
    ],
  }));

  const animateChart = !isOff && !prefersReducedMotion;

  return (
    <ChartFrame
      title={title}
      description={`Illustrative only (${ratePct}% p.a. quarterly compounding; no tax or charges deducted).`}
      accessibleSummary={summary}
      height={compact ? 170 : height}
      isEmpty={data.length === 0}
      emptyMessage="Enter a positive amount to preview illustrative FD growth."
      tableColumns={['Horizon', 'Projected maturity', 'Interest earned']}
      tableRows={tableRows}
      tableCaption="Illustrative fixed deposit growth schedule"
      className={className}
      footer={
        <div className="space-y-2">
          {milestones.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Inspect FD growth milestones"
            >
              {milestones.map((m) => {
                const active = focusedYear === m.year;
                return (
                  <button
                    key={m.year}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFocusedYear(active ? null : m.year)}
                    onFocus={() => setFocusedYear(m.year)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs clar-num tabular-nums transition-colors min-h-[28px]',
                      active
                        ? 'border-[var(--brand-btn)] bg-[var(--brand-50)] text-brand-text font-semibold'
                        : 'border-[var(--hairline)] bg-[var(--panel)] text-ink-2 hover:border-[var(--brand-b)]'
                    )}
                  >
                    <span>{m.label}:</span>
                    <span className="font-semibold text-ink">
                      {formatINR(m.maturity, { decimals: 2 })}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <SourceNote
            source={fd?.source || `Illustrative (${ratePct}% p.a. quarterly)`}
            freshness={fd?.freshness || 'illustrative'}
          />
        </div>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 14, left: 4, bottom: 2 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tokens.brandB} stopOpacity={0.44} />
              <stop offset="65%" stopColor={tokens.brandA} stopOpacity={0.14} />
              <stop offset="100%" stopColor={tokens.brandA} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={tokens.hairline} strokeOpacity={0.65} />
          <XAxis
            dataKey="label"
            tick={{ fill: tokens.ink2, fontSize: 12 }}
            axisLine={{ stroke: tokens.hairline }}
            tickLine={false}
          />
          <YAxis
            domain={['dataMin', 'auto']}
            tick={{ fill: tokens.ink2, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={62}
            tickFormatter={(val) => formatINR(Number(val))}
          />
          <Tooltip
            cursor={<LiquidChartCursor color={tokens.brandB} />}
            content={
              <GlassTip
                formatValue={(v) => formatINR(Number(v), { decimals: 2 })}
              />
            }
          />
          <Area
            type="monotone"
            dataKey="maturity"
            name="Projected maturity"
            stroke={tokens.chart1}
            strokeWidth={2.5}
            fill={`url(#${gradId})`}
            style={{ filter: isOff ? undefined : 'url(#clarAreaGlow)' }}
            activeDot={{
              r: 5,
              fill: tokens.brandB,
              stroke: tokens.panel,
              strokeWidth: 2,
            }}
            isAnimationActive={animateChart}
            animationDuration={480}
          />
          {selectedPoint && (
            <ReferenceDot
              x={selectedPoint.label}
              y={selectedPoint.maturity}
              r={5}
              fill={tokens.brandC}
              stroke={tokens.panel}
              strokeWidth={2}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
