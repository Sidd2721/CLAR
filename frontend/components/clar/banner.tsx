'use client';

import type { ReactNode } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type ClarNoticeKind =
  | 'offline'
  | 'rate_limit'
  | 'validation'
  | 'server'
  | 'auth'
  | 'partial_benchmark';

export interface NoticePreset {
  variant: NonNullable<BannerProps['variant']>;
  title: string;
  description: string;
  icon: typeof Info;
}

export const NOTICE_PRESETS: Record<ClarNoticeKind, NoticePreset> = {
  offline: {
    variant: 'warning',
    title: 'You appear to be offline',
    description:
      'Check your connection. Drafts stay in this browser until you are back online.',
    icon: WifiOff,
  },
  rate_limit: {
    variant: 'warning',
    title: 'Check limit reached',
    description:
      'Sign in to keep running checks, or wait a few minutes before trying again.',
    icon: Clock,
  },
  validation: {
    variant: 'error',
    title: 'Check the entered values',
    description:
      'Review the highlighted fields and enter values within the allowed range.',
    icon: AlertCircle,
  },
  server: {
    variant: 'error',
    title: 'Service unavailable',
    description: 'The server could not complete this request. Try again in a moment.',
    icon: AlertCircle,
  },
  auth: {
    variant: 'warning',
    title: 'Session expired',
    description: 'Sign in again to access your saved checks and goals.',
    icon: Lock,
  },
  partial_benchmark: {
    variant: 'info',
    title: 'Some reference benchmarks unavailable',
    description:
      'Showing available reference figures. Missing cards can be retried individually.',
    icon: Info,
  },
};

export interface BannerProps {
  variant?: 'info' | 'practice' | 'warning' | 'error' | 'success';
  kind?: ClarNoticeKind;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_CLASSES: Record<
  NonNullable<BannerProps['variant']>,
  { wrapper: string; icon: typeof Info; iconClass: string }
> = {
  info: {
    wrapper: 'border-[var(--hairline)] bg-[var(--panel)] text-[var(--ink)] shadow-[var(--shadow-sm)]',
    icon: Info,
    iconClass: 'text-[var(--brand-text)]',
  },
  practice: {
    wrapper: 'border-[var(--brand-btn)]/30 bg-[var(--brand-50)] text-[var(--ink)]',
    icon: Sparkles,
    iconClass: 'text-[var(--brand-text)]',
  },
  warning: {
    wrapper: 'border-[var(--verdict-warn-line)] bg-[var(--verdict-warn-tint)] text-[var(--ink)]',
    icon: AlertCircle,
    iconClass: 'text-[var(--verdict-warn)]',
  },
  error: {
    wrapper: 'border-[var(--verdict-reflect-line)] bg-[var(--verdict-reflect-tint)] text-[var(--ink)]',
    icon: AlertCircle,
    iconClass: 'text-[var(--verdict-reflect)]',
  },
  success: {
    wrapper: 'border-[var(--verdict-allow-line)] bg-[var(--verdict-allow-tint)] text-[var(--ink)]',
    icon: CheckCircle2,
    iconClass: 'text-[var(--verdict-allow)]',
  },
};

export function Banner({
  variant,
  kind,
  title,
  children,
  action,
  onDismiss,
  className,
}: BannerProps) {
  const preset = kind ? NOTICE_PRESETS[kind] : undefined;
  const resolvedVariant = variant ?? preset?.variant ?? 'info';
  const cfg = VARIANT_CLASSES[resolvedVariant];
  const Icon = preset?.icon ?? cfg.icon;
  const resolvedTitle = title ?? preset?.title;
  const resolvedBody = children ?? preset?.description;

  return (
    <div
      role={resolvedVariant === 'error' || resolvedVariant === 'warning' ? 'alert' : 'status'}
      data-slot="banner"
      data-notice-kind={kind}
      className={cn(
        'rounded-[12px] border px-4 py-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-sm',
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
          {resolvedTitle && (
            <p className="font-semibold text-[var(--ink)]">{resolvedTitle}</p>
          )}
          {resolvedBody && (
            <div className="text-[var(--ink-2)] leading-relaxed">{resolvedBody}</div>
          )}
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
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[8px] text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--sunken)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
