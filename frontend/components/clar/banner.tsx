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
    wrapper: 'glass border-brand/30 text-ink',
    icon: Info,
    iconClass: 'text-brand-text',
  },
  practice: {
    wrapper: 'glass border-brand/35 text-ink',
    icon: Sparkles,
    iconClass: 'text-brand-text',
  },
  warning: {
    wrapper:
      'border-[var(--warn-line)] bg-[var(--warn-bg)] text-ink',
    icon: AlertCircle,
    iconClass: 'text-[var(--warn)]',
  },
  error: {
    wrapper:
      'border-[var(--reflect-line)] bg-[var(--reflect-bg)] text-ink',
    icon: AlertCircle,
    iconClass: 'text-[var(--reflect)]',
  },
  success: {
    wrapper:
      'border-[var(--allow-line)] bg-[var(--allow-bg)] text-ink',
    icon: CheckCircle2,
    iconClass: 'text-[var(--allow)]',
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
        'rounded-[14px] border px-4 py-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-sm',
        cfg.wrapper,
        className
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon
          className={cn('h-4 w-4 shrink-0 mt-0.5', cfg.iconClass)}
          aria-hidden="true"
        />
        <div className="space-y-0.5 min-w-0 flex-1">
          {title && <p className="font-medium text-foreground">{title}</p>}
          <div className="text-muted-foreground leading-relaxed">{children}</div>
        </div>
      </div>

      {(action || onDismiss) && (
        <div className="flex flex-wrap items-center gap-3 shrink-0">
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
      )}
    </div>
  );
}
