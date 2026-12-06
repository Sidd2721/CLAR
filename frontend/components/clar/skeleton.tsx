'use client';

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
  if (variant === 'stat') {
    return (
      <div
        aria-hidden="true"
        className={cn('clar-skeleton rounded-[16px] h-28 w-full border border-border', className)}
      />
    );
  }

  if (variant === 'circle') {
    return (
      <div
        aria-hidden="true"
        className={cn('clar-skeleton rounded-full h-10 w-10', className)}
      />
    );
  }

  if (variant === 'panel') {
    return (
      <div
        aria-hidden="true"
        className={cn('clar-skeleton rounded-[16px] h-32 w-full border border-border', className)}
      />
    );
  }

  if (lines > 1) {
    return (
      <div aria-hidden="true" className="space-y-2.5">
        {Array.from({ length: lines }, (_, idx) => (
          <div
            key={idx}
            className={cn(
              'clar-skeleton rounded-[10px] h-4',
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
      className={cn('clar-skeleton rounded-[10px] h-4 w-full', className)}
    />
  );
}
