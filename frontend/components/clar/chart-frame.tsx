'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function ClarHatchDefs() {
  return (
    <defs>
      <pattern id="clar-hatch-allow" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--chart-1)" fillOpacity="0.88" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1.5" />
      </pattern>
      <pattern id="clar-hatch-warn" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--chart-2)" fillOpacity="0.9" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="#000000" strokeOpacity="0.2" strokeWidth="1.5" />
      </pattern>
      <pattern id="clar-hatch-reflect" width="6" height="6" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--chart-3)" fillOpacity="0.88" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1.5" />
      </pattern>
    </defs>
  );
}

export interface ChartFrameProps {
  title: string;
  description?: string;
  accessibleSummary?: string;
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
  accessibleSummary,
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

      {accessibleSummary && (
        <p className="sr-only">{accessibleSummary}</p>
      )}

      {isEmpty ? (
        <div
          className="flex items-center justify-center rounded-[10px] border border-dashed border-border bg-background/50 text-sm text-muted-foreground px-4 text-center"
          style={{ height }}
        >
          {emptyMessage}
        </div>
      ) : (
        <div style={{ height }} className="w-full min-w-0">
          {children}
        </div>
      )}

      {footer && (
        <div className="pt-2 border-t border-border text-xs text-muted-foreground">
          {footer}
        </div>
      )}
    </section>
  );
}
