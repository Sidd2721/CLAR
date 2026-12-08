'use client';

import type React from 'react';
import { Ticker } from './ticker';
import { useLiquidTilt } from './gold-coin';
import { cn } from '@/lib/utils';

const TONE_CHIP: Record<string, string> = {
  neutral: 'bg-[var(--sunken)] text-ink-2 border-[var(--hairline)]',
  clarity: 'bg-[var(--brand-50)] text-[var(--brand-text)] border-[var(--brand-100)]',
  allow: 'bg-[var(--verdict-allow-tint)] text-[var(--verdict-allow)] border-[var(--verdict-allow-line)]',
  warn: 'bg-[var(--verdict-warn-tint)] text-[var(--verdict-warn)] border-[var(--verdict-warn-line)]',
};

export interface StatTileProps {
  icon: React.ElementType;
  label: string;
  value: number;
  format: (n: number) => string;
  note?: string;
  tone?: 'neutral' | 'clarity' | 'allow' | 'warn';
  /** Enables <= 6deg 3D tilt + gloss follow ONLY for a featured stat tile (Spec 7.3). */
  featuredTilt?: boolean;
  className?: string;
}

export function StatTile({
  icon: Icon,
  label,
  value,
  format,
  note,
  tone = 'neutral',
  featuredTilt = false,
  className,
}: StatTileProps) {
  const tiltRef = useLiquidTilt<HTMLDivElement>(featuredTilt, 6);

  return (
    <div
      ref={featuredTilt ? tiltRef : undefined}
      data-spot=""
      className={cn(
        'group glass clar-hover h-full flex flex-col justify-between rounded-[20px] p-5 sm:p-6',
        featuredTilt && 'tilt raised gborder',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-medium text-ink-2">{label}</div>
        <span
          className={cn(
            'inline-grid h-8 w-8 place-items-center rounded-[10px] border shrink-0 transition-transform duration-200 group-hover:scale-105',
            TONE_CHIP[tone] ?? TONE_CHIP.neutral
          )}
          aria-hidden="true"
        >
          <Icon size={16} strokeWidth={1.75} />
        </span>
      </div>

      <div className="mt-4">
        <div className="font-display text-[28px] sm:text-[32px] font-bold leading-none text-ink clar-num tabular-nums">
          <Ticker value={value} format={format} />
        </div>
        {note && <div className="mt-2 text-xs text-ink-3 leading-relaxed">{note}</div>}
      </div>
    </div>
  );
}
