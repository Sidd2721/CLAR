'use client';

import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LiquidButton } from '@/components/clar/liquid-button';
import { IsometricEmptyIllustration } from './empty-illustration';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  secondaryHref?: string;
  illustration?: 'vessel' | 'slabs' | 'coins' | 'orb';
  icon?: LucideIcon;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryLabel,
  secondaryHref,
  illustration = 'vessel',
  icon: Icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      data-spot=""
      className={cn(
        'raised rounded-[20px] p-8 text-center space-y-5 border border-[var(--hairline)]',
        className
      )}
    >
      <div className="flex flex-col items-center gap-2">
        <IsometricEmptyIllustration variant={illustration} />
        {Icon && (
          <div className="mx-auto w-9 h-9 rounded-[12px] bg-[var(--brand-50)] flex items-center justify-center">
            <Icon className="h-4 w-4 text-[var(--brand-text)]" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="space-y-1.5 max-w-md mx-auto">
        <h2 className="text-xl font-semibold font-display text-[var(--ink)]">{title}</h2>
        <p className="text-sm text-[var(--ink-2)] leading-relaxed">{description}</p>
      </div>

      {(actionLabel || secondaryLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {actionLabel && actionHref && (
            <LiquidButton asChild>
              <Link href={actionHref}>{actionLabel}</Link>
            </LiquidButton>
          )}
          {actionLabel && !actionHref && onAction && (
            <LiquidButton type="button" onClick={onAction}>
              {actionLabel}
            </LiquidButton>
          )}
          {secondaryLabel && secondaryHref && (
            <Button asChild variant="outline" className="min-h-[44px] rounded-[12px]">
              <Link href={secondaryHref}>{secondaryLabel}</Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
