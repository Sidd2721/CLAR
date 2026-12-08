'use client';

import { useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface SkeletonProps {
  className?: string;
  variant?: 'line' | 'panel' | 'circle' | 'stat';
  lines?: number;
}

export function Skeleton({
  className,
  variant = 'line',
  lines = 1,
}: SkeletonProps) {
  const { fx } = useFxConfig();

  if (variant === 'stat') {
    return (
      <div
        aria-hidden="true"
        data-slot="skeleton"
        data-fx={fx}
        className={cn(
          'clar-skeleton rounded-[16px] h-28 w-full border border-[var(--hairline)]',
          className
        )}
      />
    );
  }

  if (variant === 'circle') {
    return (
      <div
        aria-hidden="true"
        data-slot="skeleton"
        data-fx={fx}
        className={cn('clar-skeleton rounded-full h-10 w-10', className)}
      />
    );
  }

  if (variant === 'panel') {
    return (
      <div
        aria-hidden="true"
        data-slot="skeleton"
        data-fx={fx}
        className={cn(
          'clar-skeleton rounded-[20px] h-32 w-full border border-[var(--hairline)]',
          className
        )}
      />
    );
  }

  if (lines > 1) {
    return (
      <div aria-hidden="true" data-slot="skeleton" data-fx={fx} className="space-y-2.5">
        {Array.from({ length: lines }, (_, idx) => (
          <div
            key={idx}
            className={cn(
              'clar-skeleton rounded-[8px] h-4',
              idx === lines - 1 ? 'w-3/4' : 'w-full',
              className
            )}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      data-fx={fx}
      className={cn('clar-skeleton rounded-[8px] h-4 w-full', className)}
    />
  );
}
