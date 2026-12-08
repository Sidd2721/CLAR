'use client';

import { CheckCircle2, Clock, ExternalLink, Info, AlertCircle } from 'lucide-react';
import { formatDateShort, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface SourceNoteProps {
  source: string;
  sourceUrl?: string;
  fetchedAt?: string | null;
  freshness?: string | null;
  cacheState?: 'fresh' | 'cached' | 'stale' | 'unavailable' | string;
  note?: string | null;
  className?: string;
}

const FRESHNESS_LABELS: Record<string, string> = {
  live: 'Live',
  fresh: 'Live',
  illustrative: 'Illustrative reference',
  cached: 'Cached',
  stale: 'Stale cache',
  unavailable: 'Unavailable',
};

function FreshnessIcon({ state }: { state: string }) {
  const norm = state.toLowerCase();
  if (norm === 'live' || norm === 'fresh') {
    return <CheckCircle2 className="h-3 w-3 shrink-0 text-[var(--verdict-allow)]" aria-hidden="true" />;
  }
  if (norm === 'stale') {
    return <AlertCircle className="h-3 w-3 shrink-0 text-[var(--verdict-warn)]" aria-hidden="true" />;
  }
  if (norm === 'unavailable') {
    return <AlertCircle className="h-3 w-3 shrink-0 text-[var(--verdict-reflect)]" aria-hidden="true" />;
  }
  if (norm === 'cached') {
    return <Clock className="h-3 w-3 shrink-0 text-brand-text" aria-hidden="true" />;
  }
  return <Info className="h-3 w-3 shrink-0 text-ink-2" aria-hidden="true" />;
}

export function SourceNote({
  source,
  sourceUrl,
  fetchedAt,
  freshness,
  cacheState,
  note,
  className,
}: SourceNoteProps) {
  const rawState = freshness ?? cacheState;
  const stateLabel = rawState ? FRESHNESS_LABELS[rawState] ?? rawState : null;
  const dateLabel = fetchedAt
    ? `${formatDateShort(fetchedAt)} (${formatRelative(fetchedAt)})`
    : null;

  return (
    <div className={cn('text-xs text-ink-2 space-y-1', className)}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span>
          Source:{' '}
          {sourceUrl ? (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brand-text underline underline-offset-2 hover:opacity-85"
            >
              <span>{source}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-ink font-medium">{source}</span>
          )}
        </span>
        {stateLabel && rawState && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--hairline)] bg-[var(--sunken)] text-ink font-medium">
            <FreshnessIcon state={rawState} />
            <span>{stateLabel}</span>
          </span>
        )}
        {dateLabel && <span className="text-ink-3 clar-num tabular-nums">{dateLabel}</span>}
      </div>
      {note && <p className="text-xs text-ink-3 leading-relaxed">{note}</p>}
    </div>
  );
}
