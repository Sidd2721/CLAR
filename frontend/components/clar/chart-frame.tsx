'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface ChartFrameProps {
  title: string;
  description?: string;
  height?: number;
  isEmpty?: boolean;
  emptyMessage?: string;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ChartFrame({
  title,
  description,
  height = 240,
  isEmpty = false,
  emptyMessage = 'No data to chart yet.',
  footer,
  children,
  className,
}: ChartFrameProps) {
  return (
    <section
      aria-label={title}
      className={cn('rounded-[16px] border border-border bg-card p-5 space-y-4', className)}
    >
      <div className="space-y-1">
        <h2 className="text-lg font-semibold font-display text-foreground">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>

      {isEmpty ? (
        <div
          className="flex items-center justify-center rounded-[10px] border border-dashed border-border bg-background/50 text-sm text-muted-foreground"
          style={{ height }}
        >
          {emptyMessage}
        </div>
      ) : (
        <div style={{ height }} className="w-full min-w-0">
          {children}
        </div>
      )}

      {footer && <div className="pt-1 border-t border-border text-xs text-muted-foreground">{footer}</div>}
    </section>
  );
}
