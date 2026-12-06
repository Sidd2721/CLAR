'use client';

import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StatLineProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  tone?: 'default' | 'clarity' | 'allow' | 'warn' | 'reflect';
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<StatLineProps['tone']>, string> = {
  default: 'text-foreground',
  clarity: 'text-[var(--clarity)]',
  allow: 'text-[var(--verdict-allow)]',
  warn: 'text-[var(--verdict-warn)]',
  reflect: 'text-[var(--verdict-reflect)]',
};

export function StatLine({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
  className,
}: StatLineProps) {
  return (
    <div
      className={cn(
        'rounded-[16px] border border-border bg-card p-5 flex flex-col gap-1.5',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />}
      </div>
      <p className={cn('text-[28px] leading-tight font-semibold font-display tabular-nums', TONE_CLASSES[tone])}>
        {value}
      </p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
