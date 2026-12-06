'use client';

import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BannerProps {
  variant?: 'info' | 'practice' | 'warning' | 'error' | 'success';
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_CLASSES: Record<
  NonNullable<BannerProps['variant']>,
  { wrapper: string; icon: typeof Info; iconClass: string }
> = {
  info: {
    wrapper: 'border-[var(--clarity)]/30 bg-[var(--banner-bg)] text-foreground',
    icon: Info,
    iconClass: 'text-[var(--clarity)]',
  },
  practice: {
    wrapper: 'border-[var(--clarity)]/35 bg-[var(--practice-bg)] text-foreground',
    icon: Sparkles,
    iconClass: 'text-[var(--clarity)]',
  },
  warning: {
    wrapper:
      'border-[var(--verdict-warn-border)] bg-[var(--verdict-warn-bg)] text-foreground',
    icon: AlertCircle,
    iconClass: 'text-[var(--verdict-warn)]',
  },
  error: {
    wrapper:
      'border-[var(--verdict-reflect-border)] bg-[var(--verdict-reflect-bg)] text-foreground',
    icon: AlertCircle,
    iconClass: 'text-[var(--verdict-reflect)]',
  },
  success: {
    wrapper:
      'border-[var(--verdict-allow-border)] bg-[var(--verdict-allow-bg)] text-foreground',
    icon: CheckCircle2,
    iconClass: 'text-[var(--verdict-allow)]',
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
  const cfg = VARIANT_CLASSES[variant];
  const Icon = cfg.icon;

  return (
    <div
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      className={cn(
        'rounded-[14px] border px-4 py-3 flex items-start justify-between gap-3 text-sm',
        cfg.wrapper,
        className
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon
          className={cn('h-4 w-4 shrink-0 mt-0.5', cfg.iconClass)}
          aria-hidden="true"
        />
        <div className="space-y-0.5 min-w-0">
          {title && <p className="font-medium text-foreground">{title}</p>}
          <div className="text-muted-foreground leading-relaxed">{children}</div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notice"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[8px] text-muted-foreground hover:text-foreground hover:bg-background/50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
