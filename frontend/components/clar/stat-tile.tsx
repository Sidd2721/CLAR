'use client';

import type React from 'react';
import { Ticker } from './ticker';
import { cn } from '@/lib/utils';

const TONE_CHIP: Record<string, string> = {
  neutral: 'bg-sunken text-ink-2',
  clarity: 'bg-brand/12 text-brand-text',
  allow: 'bg-[var(--allow-bg)] text-[var(--allow)]',
  warn: 'bg-[var(--warn-bg)] text-[var(--warn)]',
};

export function StatTile({
  icon: Icon,
  label,
  value,
  format,
  note,
  tone = 'neutral',
  className,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  format: (n: number) => string;
  note?: string;
  tone?: 'neutral' | 'clarity' | 'allow' | 'warn';
  className?: string;
}) {
  return (
    <div
      className={cn(
        'glass h-full flex flex-col justify-between rounded-[20px] p-5 sm:p-6',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-medium text-ink-2">{label}</div>
        <span
          className={cn(
            'inline-grid h-8 w-8 place-items-center rounded-[10px] shrink-0',
            TONE_CHIP[tone] ?? TONE_CHIP.neutral
          )}
          aria-hidden="true"
        >
          <Icon size={16} strokeWidth={1.75} />
        </span>
      </div>

      <div className="mt-4">
        <div className="font-display text-[28px] sm:text-[32px] font-bold leading-none text-ink tabular-nums">
          <Ticker value={value} format={format} />
        </div>
        {note && <div className="mt-2 text-xs text-ink-3">{note}</div>}
      </div>
    </div>
  );
}
