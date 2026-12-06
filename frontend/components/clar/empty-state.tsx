'use client';

import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  icon?: LucideIcon;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  icon: Icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'rounded-[16px] border border-border bg-card p-8 text-center space-y-4',
        className
      )}
    >
      <div className="flex flex-col items-center gap-3">
        {Icon ? (
          <div className="mx-auto w-11 h-11 rounded-full bg-muted flex items-center justify-center">
            <Icon className="h-5 w-5 text-[var(--clarity)]" aria-hidden="true" />
          </div>
        ) : (
          <div aria-hidden="true" className="flex items-center justify-center gap-1.5">
            <span className="h-3 w-7 rounded-[4px] bg-[var(--clarity-bright)]" />
            <span className="h-3 w-7 rounded-[4px] bg-[var(--clarity)]/45" />
            <span className="h-3 w-7 rounded-[4px] bg-muted border border-border" />
          </div>
        )}
      </div>

      <div className="space-y-1.5 max-w-md mx-auto">
        <h2 className="text-lg font-semibold font-display text-foreground">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {actionLabel && actionHref && (
        <Button asChild className="min-h-[44px] rounded-[10px]">
          <Link href={actionHref}>{actionLabel}</Link>
        </Button>
      )}
      {actionLabel && !actionHref && onAction && (
        <Button type="button" onClick={onAction} className="min-h-[44px] rounded-[10px]">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
