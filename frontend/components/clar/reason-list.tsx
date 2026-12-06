'use client';

import { useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ReasonListProps {
  reasons: string[];
  defaultOpen?: boolean;
  title?: string;
  emptyText?: string;
  className?: string;
}

export function ReasonList({
  reasons,
  defaultOpen = false,
  title = 'Why we said this',
  emptyText = 'No rule warnings were triggered for this spend.',
  className,
}: ReasonListProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={cn('rounded-[16px] border border-border bg-card', className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left min-h-[44px] rounded-[16px]"
      >
        <span className="text-sm font-medium text-foreground">
          {title}
          {reasons.length > 0 ? ` (${reasons.length})` : ''}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-muted-foreground transition-transform duration-200 shrink-0',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-border">
          {reasons.length === 0 ? (
            <p className="text-sm text-muted-foreground pt-2">{emptyText}</p>
          ) : (
            <ul className="space-y-2.5 pt-2.5">
              {reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-foreground leading-relaxed">
                  <Info
                    className="h-4 w-4 text-[var(--clarity)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
