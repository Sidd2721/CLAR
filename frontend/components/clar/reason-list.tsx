'use client';

import { useState } from 'react';
import { ChevronDown, HelpCircle, Info } from 'lucide-react';
import { explainReasonSentence } from '@/lib/copy';
import { useFxConfig } from '@/lib/motion';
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
  const { isOff } = useFxConfig();

  return (
    <div
      data-spot=""
      className={cn(
        'clar-hover rounded-[20px] border border-[var(--hairline)] bg-[var(--panel)]',
        className
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left min-h-[44px] rounded-[20px] hover:bg-[var(--sunken)]/60 transition-colors duration-150"
      >
        <span className="text-sm font-semibold text-ink">
          {title}
          {reasons.length > 0 ? ` (${reasons.length})` : ''}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-ink-2 shrink-0',
            !isOff && 'transition-transform duration-200',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {/* Accordion grid-template-rows 0fr -> 1fr transition (Spec 7.6) */}
      <div
        className={cn(
          'grid',
          !isOff && 'transition-[grid-template-rows] duration-200 ease-[cubic-bezier(0.2,0,0,1)]',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className="overflow-hidden">
          {open && (
            <div className="px-4 pb-4 pt-1 border-t border-[var(--hairline)]">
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
                              className="h-4 w-4 text-brand-text shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{reason}</span>
                          </div>
                          <button
                            type="button"
                            aria-expanded={hintOpen}
                            aria-label={`Meaning: ${meta.title}`}
                            onClick={() => setExpandedHintIdx(hintOpen ? null : idx)}
                            className="inline-flex items-center gap-1 shrink-0 rounded-full px-2 py-1 text-xs font-medium text-brand-text hover:bg-[var(--brand-50)] min-h-[28px]"
                          >
                            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Meaning</span>
                          </button>
                        </div>
                        {hintOpen && (
                          <div className="ml-6 rounded-xl bg-[var(--sunken)] px-3 py-2 text-xs text-ink-2 leading-relaxed border border-[var(--hairline)]">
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
      </div>
    </div>
  );
}
