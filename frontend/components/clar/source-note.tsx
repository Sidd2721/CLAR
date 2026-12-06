'use client';

import { ExternalLink } from 'lucide-react';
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
    <div className={cn('text-xs text-muted-foreground space-y-1', className)}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span>
          Source:{' '}
          {sourceUrl ? (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--clarity)] underline underline-offset-2 hover:opacity-85"
            >
              <span>{source}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-foreground font-medium">{source}</span>
          )}
        </span>
        {stateLabel && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-border bg-muted/50 text-foreground">
            {stateLabel}
          </span>
        )}
        {dateLabel && <span>{dateLabel}</span>}
      </div>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
