'use client';

import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { APIError } from '@/lib/api/client';
import { NOTICE_PRESETS, type ClarNoticeKind } from './banner';
import { cn } from '@/lib/utils';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  kind?: ClarNoticeKind;
  error?: unknown;
  actionLabel?: string;
  actionHref?: string;
  onRetry?: () => void;
  className?: string;
}

export function resolveNoticeKindFromError(error: unknown): ClarNoticeKind | undefined {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'offline';
  }
  if (error instanceof APIError) {
    if (error.status === 429 || error.kind === 'rate_limit') return 'rate_limit';
    if (error.status === 422 || error.kind === 'validation') return 'validation';
    if (error.status === 401 || error.status === 403 || error.kind === 'auth') return 'auth';
    if (error.kind === 'network' || error.status === 0) return 'offline';
    if (error.status >= 500 || error.kind === 'server') return 'server';
  }
  return undefined;
}

export function ErrorState({
  title,
  message,
  kind,
  error,
  actionLabel,
  actionHref,
  onRetry,
  className,
}: ErrorStateProps) {
  const resolvedKind = kind ?? resolveNoticeKindFromError(error);
  const preset = resolvedKind ? NOTICE_PRESETS[resolvedKind] : undefined;
  const Icon = preset?.icon ?? NOTICE_PRESETS.server.icon;
  const resolvedTitle = title ?? preset?.title ?? 'Could not load this view';
  const resolvedMessage =
    message ??
    (error instanceof Error && error.message ? error.message : undefined) ??
    preset?.description ??
    'The request did not complete. Try again in a moment.';

  const isWarning = preset?.variant === 'warning';
  const isInfo = preset?.variant === 'info';

  const surfaceClass = isInfo
    ? 'border-[var(--hairline)] bg-[var(--panel)]'
    : isWarning
      ? 'border-[var(--verdict-warn-line)] bg-[var(--verdict-warn-tint)]'
      : 'border-[var(--verdict-reflect-line)] bg-[var(--verdict-reflect-tint)]';

  const iconClass = isInfo
    ? 'text-[var(--brand-text)]'
    : isWarning
      ? 'text-[var(--verdict-warn)]'
      : 'text-[var(--verdict-reflect)]';

  const resolvedActionLabel =
    actionLabel ?? (resolvedKind === 'auth' ? 'Sign in' : 'Try again');

  return (
    <div
      role="alert"
      data-slot="error-state"
      data-notice-kind={resolvedKind}
      className={cn(
        'rounded-[16px] border p-5 sm:p-6 space-y-4 text-[var(--ink)]',
        surfaceClass,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn('h-5 w-5 shrink-0 mt-0.5', iconClass)} aria-hidden="true" />
        <div className="space-y-1 min-w-0">
          <h2 className="text-base font-semibold text-[var(--ink)]">{resolvedTitle}</h2>
          <p className="text-sm text-[var(--ink-2)] leading-relaxed">{resolvedMessage}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {actionHref && (
          <Button asChild variant="outline" className="min-h-[44px] rounded-[12px]">
            <Link href={actionHref}>{resolvedActionLabel}</Link>
          </Button>
        )}
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            onClick={onRetry}
            className="min-h-[44px] rounded-[12px]"
          >
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
            {actionLabel ?? 'Try again'}
          </Button>
        )}
      </div>
    </div>
  );
}
