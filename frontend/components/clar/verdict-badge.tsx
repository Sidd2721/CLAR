'use client';

import { AlertTriangle, CheckCircle2, PauseCircle } from 'lucide-react';
import type { Decision } from '@/lib/api/client';
import { VERDICT_META } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface VerdictBadgeProps {
  verdict: Decision;
  size?: 'sm' | 'md' | 'lg';
  showCode?: boolean;
  className?: string;
}

const VERDICT_CONFIG: Record<
  Decision,
  {
    icon: typeof CheckCircle2;
    styleClass: string;
  }
> = {
  ALLOW: {
    icon: CheckCircle2,
    styleClass:
      'bg-[var(--verdict-allow-tint)] text-[var(--verdict-allow)] border-[var(--verdict-allow-border)]',
  },
  WARN: {
    icon: AlertTriangle,
    styleClass:
      'bg-[var(--verdict-warn-tint)] text-[var(--verdict-warn)] border-[var(--verdict-warn-border)]',
  },
  REFLECT: {
    icon: PauseCircle,
    styleClass:
      'bg-[var(--verdict-reflect-tint)] text-[var(--verdict-reflect)] border-[var(--verdict-reflect-border)]',
  },
};

const SIZE_CLASSES = {
  sm: 'px-2.5 py-1 text-xs gap-1.5',
  md: 'px-3 py-1.5 text-sm gap-2',
  lg: 'px-3.5 py-2 text-base gap-2',
};

const ICON_SIZES = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

export function VerdictBadge({
  verdict,
  size = 'md',
  showCode = false,
  className,
}: VerdictBadgeProps) {
  const { icon: Icon, styleClass } = VERDICT_CONFIG[verdict] ?? VERDICT_CONFIG.WARN;
  const meta = VERDICT_META[verdict] ?? VERDICT_META.WARN;

  return (
    <span
      data-verdict={verdict.toLowerCase()}
      className={cn(
        'inline-flex items-center font-semibold rounded-full border leading-none select-none',
        'forced-colors:border-[ButtonText]',
        styleClass,
        SIZE_CLASSES[size],
        className
      )}
    >
      <Icon className={cn(ICON_SIZES[size], 'shrink-0')} aria-hidden="true" />
      <span>{meta.label}</span>
      {showCode && (
        <span className="opacity-80 text-[11px] font-medium">({meta.code})</span>
      )}
    </span>
  );
}
