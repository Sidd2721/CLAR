'use client';

import { cn } from '@/lib/utils';

export interface ProgressBarProps {
  value: number;
  max: number;
  ghostValue?: number;
  label?: string;
  valueLabel?: string;
  ghostLabel?: string;
  tone?: 'clarity' | 'allow' | 'warn' | 'reflect';
  className?: string;
}

const FILL_CLASSES: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  clarity: 'bg-[var(--clarity)]',
  allow: 'bg-[var(--verdict-allow)]',
  warn: 'bg-[var(--verdict-warn)]',
  reflect: 'bg-[var(--verdict-reflect)]',
};

export function ProgressBar({
  value,
  max,
  ghostValue = 0,
  label,
  valueLabel,
  ghostLabel,
  tone = 'clarity',
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const safeVal = Math.max(0, Math.min(safeMax, value));
  const pct = Math.round((safeVal / safeMax) * 1000) / 10;

  const safeGhost = Math.max(0, Math.min(safeMax - safeVal, ghostValue));
  const ghostPct = Math.round((safeGhost / safeMax) * 1000) / 10;

  return (
    <div className={cn('space-y-2', className)}>
      {(label || valueLabel) && (
        <div className="flex items-baseline justify-between gap-2 text-sm">
          {label && <span className="font-medium text-foreground">{label}</span>}
          {valueLabel && (
            <span className="text-muted-foreground tabular-nums">{valueLabel}</span>
          )}
        </div>
      )}

      <div
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.round(safeVal)}
        className="h-3 w-full rounded-full bg-muted overflow-hidden flex border border-input"
      >
        <div
          className={cn('h-full transition-all duration-300', tone !== 'clarity' && FILL_CLASSES[tone])}
          style={{
            width: `${pct}%`,
            ...(tone === 'clarity' ? { background: 'var(--grad)' } : {}),
          }}
        />
        {ghostPct > 0 && (
          <div
            aria-hidden="true"
            title={ghostLabel}
            className="h-full bg-[var(--verdict-warn)]/35 border-l border-dashed border-[var(--verdict-warn)]"
            style={{ width: `${ghostPct}%` }}
          />
        )}
      </div>

      {ghostLabel && ghostPct > 0 && (
        <p className="text-xs text-muted-foreground">{ghostLabel}</p>
      )}
    </div>
  );
}
