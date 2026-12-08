'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import type { Decision } from '@/lib/api/client';
import { useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface ChartThemeTokens {
  chart1: string;
  chart2: string;
  chart3: string;
  chart4: string;
  chart5: string;
  brandA: string;
  brandB: string;
  brandC: string;
  brandText: string;
  allow: string;
  warn: string;
  reflect: string;
  ink: string;
  ink2: string;
  ink3: string;
  hairline: string;
  panel: string;
  sunken: string;
}

const DEFAULT_TOKENS: ChartThemeTokens = {
  chart1: '#4F46E5',
  chart2: '#0EA5E9',
  chart3: '#14B8A6',
  chart4: '#7C3AED',
  chart5: '#64748B',
  brandA: '#4F46E5',
  brandB: '#0EA5E9',
  brandC: '#14B8A6',
  brandText: '#4F46E5',
  allow: '#166534',
  warn: '#92400E',
  reflect: '#B91C1C',
  ink: '#0C1226',
  ink2: '#3B4560',
  ink3: '#566080',
  hairline: '#D9DFEE',
  panel: '#FFFFFF',
  sunken: '#EBEFF8',
};

function readToken(style: CSSStyleDeclaration, name: string, fallback: string): string {
  const val = style.getPropertyValue(name).trim();
  return val || fallback;
}

function readAllChartTokens(): ChartThemeTokens {
  if (typeof window === 'undefined') return DEFAULT_TOKENS;
  const style = getComputedStyle(document.documentElement);
  return {
    chart1: readToken(style, '--chart-1', DEFAULT_TOKENS.chart1),
    chart2: readToken(style, '--chart-2', DEFAULT_TOKENS.chart2),
    chart3: readToken(style, '--chart-3', DEFAULT_TOKENS.chart3),
    chart4: readToken(style, '--chart-4', DEFAULT_TOKENS.chart4),
    chart5: readToken(style, '--chart-5', DEFAULT_TOKENS.chart5),
    brandA: readToken(style, '--brand-a', DEFAULT_TOKENS.brandA),
    brandB: readToken(style, '--brand-b', DEFAULT_TOKENS.brandB),
    brandC: readToken(style, '--brand-c', DEFAULT_TOKENS.brandC),
    brandText: readToken(style, '--brand-text', DEFAULT_TOKENS.brandText),
    allow: readToken(style, '--verdict-allow', DEFAULT_TOKENS.allow),
    warn: readToken(style, '--verdict-warn', DEFAULT_TOKENS.warn),
    reflect: readToken(style, '--verdict-reflect', DEFAULT_TOKENS.reflect),
    ink: readToken(style, '--ink', DEFAULT_TOKENS.ink),
    ink2: readToken(style, '--ink-2', DEFAULT_TOKENS.ink2),
    ink3: readToken(style, '--ink-3', DEFAULT_TOKENS.ink3),
    hairline: readToken(style, '--hairline', DEFAULT_TOKENS.hairline),
    panel: readToken(style, '--panel', DEFAULT_TOKENS.panel),
    sunken: readToken(style, '--sunken', DEFAULT_TOKENS.sunken),
  };
}

/**
 * Dynamically reads active theme CSS custom properties and re-renders charts
 * cleanly when data-theme, data-mode, data-palette, or .dark changes without remounting data.
 */
export function useChartTokens(): ChartThemeTokens {
  const [tokens, setTokens] = useState<ChartThemeTokens>(DEFAULT_TOKENS);

  useEffect(() => {
    const sync = () => {
      const next = readAllChartTokens();
      setTokens((prev) => {
        for (const k of Object.keys(next) as Array<keyof ChartThemeTokens>) {
          if (prev[k] !== next[k]) return next;
        }
        return prev;
      });
    };
    sync();

    const observer = new MutationObserver(() => {
      sync();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-mode', 'data-palette', 'class'],
    });

    return () => observer.disconnect();
  }, []);

  return tokens;
}

export function clarBarGrad(verdict: Decision): string {
  switch (verdict) {
    case 'ALLOW':
      return 'var(--verdict-allow)';
    case 'WARN':
      return 'var(--verdict-warn)';
    case 'REFLECT':
      return 'var(--verdict-reflect)';
  }
}

export function clarTealGrad(): string {
  return 'url(#clarSharedTealGrad)';
}

export function clarLiquidAreaGrad(): string {
  return 'url(#clarSharedLiquidAreaGrad)';
}

export function ClarHatchDefs() {
  return null;
}

/**
 * Vertical liquid hover line + glowing droplet marker for Recharts <Tooltip cursor={...} />.
 */
export function LiquidChartCursor(props: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  points?: Array<{ x: number; y: number }>;
  color?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `clarCursorLine-${uid}`;
  const { points, x = 0, y = 0, width = 0, height = 0, color = 'var(--brand-b)' } = props;

  const activePoint = points && points.length > 0 ? points[0] : null;
  const cx = activePoint ? activePoint.x : x + width / 2;
  const cy = activePoint ? activePoint.y : y + 8;
  const topY = y;
  const bottomY = y + height;

  if (!Number.isFinite(cx) || height <= 0) return null;

  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.15" />
          <stop offset="45%" stopColor={color} stopOpacity="0.75" />
          <stop offset="100%" stopColor={color} stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <line
        x1={cx}
        y1={topY}
        x2={cx}
        y2={bottomY}
        stroke={`url(#${gradId})`}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="7" fill={color} fillOpacity="0.22" />
      <circle
        cx={cx}
        cy={cy}
        r="4"
        fill={color}
        stroke="var(--panel)"
        strokeWidth="1.75"
      />
    </g>
  );
}

export function GlassTip({
  active,
  payload,
  label,
  formatValue,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  formatValue?: (v: number) => string;
}) {
  const { isOff } = useFxConfig();
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const val = Number(item?.value ?? 0);
  const formatted = formatValue ? formatValue(val) : String(val);

  return (
    <div
      className={cn(
        'glass-tier-a rounded-[12px] px-3.5 py-2.5 text-xs shadow-md',
        !isOff && 'transition-transform duration-150'
      )}
    >
      <div className="font-medium text-ink-2">{label ?? item?.name}</div>
      <div className="mt-0.5 font-display text-sm font-bold text-brand-text clar-num tabular-nums">
        {formatted}
      </div>
    </div>
  );
}

export interface ChartTableRow {
  id?: string;
  cells: Array<string | number>;
}

export interface ChartFrameProps {
  title: string;
  description?: string;
  accessibleSummary?: string;
  height?: number;
  isEmpty?: boolean;
  emptyMessage?: string;
  action?: ReactNode;
  footer?: ReactNode;
  tableColumns?: string[];
  tableRows?: ChartTableRow[];
  tableCaption?: string;
  defaultView?: 'chart' | 'table';
  children: ReactNode;
  className?: string;
}

export function ChartFrame({
  title,
  description,
  accessibleSummary,
  height = 240,
  isEmpty = false,
  emptyMessage = 'No data to chart yet.',
  action,
  footer,
  tableColumns,
  tableRows,
  tableCaption,
  defaultView = 'chart',
  children,
  className,
}: ChartFrameProps) {
  const [view, setView] = useState<'chart' | 'table'>(defaultView);
  const hasTable = Boolean(tableColumns?.length && tableRows?.length);
  const showingTable = hasTable && view === 'table';

  return (
    <section
      aria-label={title}
      className={cn('raised rounded-[20px] p-5 sm:p-6 space-y-4', className)}
    >
      {/* Shared SVG gradient & liquid area glow defs bound to active CSS custom properties */}
      <svg
        width="0"
        height="0"
        className="absolute pointer-events-none opacity-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="clarSharedTealGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--brand-b)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--brand-a)' }} />
          </linearGradient>
          <linearGradient id="clarSharedLiquidAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--brand-b)', stopOpacity: 0.42 }} />
            <stop offset="55%" style={{ stopColor: 'var(--brand-a)', stopOpacity: 0.16 }} />
            <stop offset="100%" style={{ stopColor: 'var(--brand-a)', stopOpacity: 0.02 }} />
          </linearGradient>
          <filter id="clarAreaGlow" x="-10%" y="-20%" width="120%" height="140%">
            <feDropShadow
              dx="0"
              dy="4"
              stdDeviation="4"
              floodColor="var(--brand-b)"
              floodOpacity="0.32"
            />
          </filter>
        </defs>
      </svg>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2 className="text-lg font-semibold font-display text-ink">{title}</h2>
          {description && <p className="text-sm text-ink-2">{description}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0 pt-0.5">
          {hasTable && !isEmpty && (
            <button
              type="button"
              aria-pressed={showingTable}
              onClick={() => setView((v) => (v === 'chart' ? 'table' : 'chart'))}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--control-border)] bg-[var(--panel)] px-3 py-1 text-xs font-medium text-ink hover:border-[var(--brand-btn)] min-h-[30px]"
            >
              {showingTable ? (
                <>
                  <BarChart3 className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />
                  <span>Show chart</span>
                </>
              ) : (
                <>
                  <Table2 className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />
                  <span>Show table</span>
                </>
              )}
            </button>
          )}
          {action && <div>{action}</div>}
        </div>
      </div>

      {accessibleSummary && <p className="sr-only">{accessibleSummary}</p>}

      {isEmpty ? (
        <div
          className="flex items-center justify-center rounded-xl border border-dashed border-[var(--hairline)] bg-[var(--sunken)]/60 text-sm text-ink-2 px-4 text-center"
          style={{ height }}
        >
          {emptyMessage}
        </div>
      ) : showingTable && tableColumns && tableRows ? (
        <div
          className="w-full overflow-x-auto rounded-xl border border-[var(--hairline)] bg-[var(--sunken)]/45"
          style={{ minHeight: Math.min(height, 180) }}
        >
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">{tableCaption ?? title}</caption>
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--panel)]/85">
                {tableColumns.map((col) => (
                  <th
                    key={col}
                    scope="col"
                    className="px-3.5 py-2.5 text-xs font-semibold text-ink-2"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, idx) => (
                <tr
                  key={row.id ?? idx}
                  className="border-b border-[var(--hairline)]/60 last:border-b-0"
                >
                  {row.cells.map((cell, cellIdx) => (
                    <td
                      key={cellIdx}
                      className={cn(
                        'px-3.5 py-2 text-ink',
                        cellIdx > 0 && 'clar-num tabular-nums font-medium'
                      )}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ height, minHeight: height }} className="w-full min-w-0">
          {children}
        </div>
      )}

      {footer && (
        <div className="pt-3 border-t border-[var(--hairline)] text-xs text-ink-3">
          {footer}
        </div>
      )}
    </section>
  );
}
