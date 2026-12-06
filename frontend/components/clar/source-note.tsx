'use client';

import { ExternalLink } from 'lucide-react';
import { formatDateShort, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface SourceNoteProps {
  source: string;
  sourceUrl?: string;
  fetchedAt?: string | null;
  cacheState?: 'fresh' | 'cached' | 'stale' | 'unavailable' | string;
  note?: string | null;
  className?: string;
}

const CACHE_LABELS: Record<string, string> = {
  fresh: 'Live',
  cached: 'Cached',
  stale: 'Stale cache',
  unavailable: 'Unavailable',
};

export function SourceNote({
  source,
  sourceUrl,
  fetchedAt,
  cacheState,
  note,
  className,
}: SourceNoteProps) {
  const stateLabel = cacheState ? CACHE_LABELS[cacheState] ?? cacheState : null;
  const dateLabel = fetchedAt
    ? `${formatDateShort(fetchedAt)} (${formatRelative(fetchedAt)})`
    : 'Date unavailable';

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
        <span>{dateLabel}</span>
      </div>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
