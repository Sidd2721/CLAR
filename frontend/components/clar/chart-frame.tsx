'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { Decision } from '@/lib/api/client';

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

export function ClarHatchDefs() {
  return null;
}

export function GlassTip({
  active,
  payload,
  label,
  formatValue,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number }>;
  label?: string;
  formatValue?: (v: number) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const val = Number(item?.value ?? 0);
  const formatted = formatValue ? formatValue(val) : String(val);

  return (
    <div className="raised rounded-[12px] px-3.5 py-2.5 text-xs shadow-md">
      <div className="font-medium text-ink-2">{label ?? item?.name}</div>
      <div className="mt-0.5 font-display text-sm font-bold text-brand-text tabular-nums">
        {formatted}
      </div>
    </div>
  );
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
  children,
  className,
}: ChartFrameProps) {
  return (
    <section
      aria-label={title}
      className={cn('raised rounded-[20px] p-5 sm:p-6 space-y-4', className)}
    >
      {/* Shared SVG gradient defs mounted outside Recharts so URL fills resolve across all browsers */}
      <svg width="0" height="0" className="absolute pointer-events-none opacity-0" aria-hidden="true">
        <defs>
          <linearGradient id="clarSharedTealGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--sky)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--clarity)' }} />
          </linearGradient>
        </defs>
      </svg>

      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold font-display text-ink">{title}</h2>
          {description && <p className="text-sm text-ink-2">{description}</p>}
        </div>
        {action && <div className="shrink-0 pt-0.5">{action}</div>}
      </div>

      {accessibleSummary && <p className="sr-only">{accessibleSummary}</p>}

      {isEmpty ? (
        <div
          className="flex items-center justify-center rounded-xl border border-dashed border-line bg-canvas-2/60 text-sm text-ink-2 px-4 text-center"
          style={{ height }}
        >
          {emptyMessage}
        </div>
      ) : (
        <div style={{ height }} className="w-full min-w-0">
          {children}
        </div>
      )}

      {footer && (
        <div className="pt-3 border-t border-line text-xs text-ink-3">
          {footer}
        </div>
      )}
    </section>
  );
}
