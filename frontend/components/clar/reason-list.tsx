'use client';

import { useState } from 'react';
import { ChevronDown, HelpCircle, Info } from 'lucide-react';
import { explainReasonSentence } from '@/lib/copy';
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
  const [expandedHintIdx, setExpandedHintIdx] = useState<number | null>(null);

  return (
    <div className={cn('rounded-[20px] border border-line bg-surface', className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left min-h-[44px] rounded-[20px]"
      >
        <span className="text-sm font-semibold text-ink">
          {title}
          {reasons.length > 0 ? ` (${reasons.length})` : ''}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-ink-2 transition-transform duration-200 shrink-0',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-line">
          {reasons.length === 0 ? (
            <p className="text-sm text-ink-2 pt-2">{emptyText}</p>
          ) : (
            <ul className="space-y-3 pt-3">
              {reasons.map((reason, idx) => {
                const hintOpen = expandedHintIdx === idx;
                const meta = explainReasonSentence(reason);
                return (
                  <li key={idx} className="space-y-1.5">
                    <div className="flex items-start justify-between gap-3 text-sm text-ink leading-relaxed">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Info
                          className="h-4 w-4 text-brand shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{reason}</span>
                      </div>
                      <button
                        type="button"
                        aria-expanded={hintOpen}
                        aria-label={`Meaning: ${meta.title}`}
                        onClick={() => setExpandedHintIdx(hintOpen ? null : idx)}
                        className="inline-flex items-center gap-1 shrink-0 rounded-full px-2 py-1 text-xs font-medium text-brand-text hover:bg-brand/10 min-h-[28px]"
                      >
                        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Meaning</span>
                      </button>
                    </div>
                    {hintOpen && (
                      <div className="ml-6 rounded-xl bg-canvas-2 px-3 py-2 text-xs text-ink-2 leading-relaxed">
                        <span className="font-semibold text-ink">{meta.title}: </span>
                        {meta.explanation}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
