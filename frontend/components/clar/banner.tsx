'use client';

import type { ReactNode } from 'react';
import { Info, FlaskConical, AlertTriangle, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BannerProps {
  variant?: 'info' | 'practice' | 'warning' | 'example';
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_CONFIG = {
  info: {
    icon: Info,
    style: 'border-border bg-card text-foreground',
    iconColor: 'text-[var(--clarity)]',
  },
  practice: {
    icon: FlaskConical,
    style: 'border-dashed border-[var(--clarity)]/50 bg-[var(--clarity)]/8 text-foreground',
    iconColor: 'text-[var(--clarity)]',
  },
  warning: {
    icon: AlertTriangle,
    style: 'border-[var(--verdict-warn-border)] bg-[var(--verdict-warn-bg)] text-foreground',
    iconColor: 'text-[var(--verdict-warn)]',
  },
  example: {
    icon: Sparkles,
    style: 'border-[var(--clarity)]/35 bg-[var(--clarity)]/6 text-foreground',
    iconColor: 'text-[var(--clarity)]',
  },
};

export function Banner({
  variant = 'info',
  title,
  children,
  action,
  onDismiss,
  className,
}: BannerProps) {
  const { icon: Icon, style, iconColor } = VARIANT_CONFIG[variant];

  return (
    <div
      role={variant === 'warning' ? 'alert' : 'status'}
      className={cn(
        'rounded-[16px] border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm',
        style,
        className
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <Icon className={cn('h-4 w-4 shrink-0 mt-0.5', iconColor)} aria-hidden="true" />
        <div className="min-w-0">
          {title && <p className="font-medium text-foreground">{title}</p>}
          <div className="text-muted-foreground text-sm">{children}</div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notice"
            className="p-1.5 rounded-[10px] text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
