'use client';

import type React from 'react';
import { Ticker } from './ticker';
import { cn } from '@/lib/utils';

const TONE_ICON_BG: Record<string, string> = {
  neutral: 'var(--grad)',
  clarity: 'linear-gradient(135deg, var(--clarity), var(--sky))',
  allow: 'linear-gradient(135deg, var(--verdict-allow), var(--clarity))',
  warn: 'linear-gradient(135deg, var(--verdict-warn), var(--brand))',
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
    <div className={cn('glass gborder rounded-[20px] p-5', className)}>
      <span
        className="inline-grid h-9 w-9 place-items-center rounded-xl text-white shadow-sm"
        style={{ background: TONE_ICON_BG[tone] ?? TONE_ICON_BG.neutral }}
        aria-hidden="true"
      >
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <div className="mt-4 font-display text-[34px] font-bold leading-none text-ink tabular-nums">
        <Ticker value={value} format={format} />
      </div>
      <div className="mt-1.5 text-sm font-medium text-ink-2">{label}</div>
      {note && <div className="mt-1.5 text-xs text-ink-3">{note}</div>}
    </div>
  );
}
