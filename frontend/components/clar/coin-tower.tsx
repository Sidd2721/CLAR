'use client';

import { useId, useState } from 'react';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface CoinTowerProps {
  saved: number;
  target: number;
  max?: number;
  /** Brand discs by default so savings goals never use gold (#F2C14E is reserved for GoldCoin). */
  tone?: 'brand' | 'gold';
  className?: string;
}

export function CoinTower({
  saved,
  target,
  max = 12,
  tone = 'brand',
  className,
}: CoinTowerProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `clarTowerGrad-${uid}`;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const safeTarget = Math.max(target, 1);
  const filled = Math.max(0, Math.min(max, Math.round((saved / safeTarget) * max)));
  const perDisc = Math.round(safeTarget / max);
  const gap = 9;
  const width = 96;
  const height = max * gap + 22;

  const edgeColor =
    tone === 'gold'
      ? '#B9801A'
      : 'color-mix(in srgb, var(--brand-a) 72%, #000000)';
  const strokeColor = tone === 'gold' ? '#FFE9A8' : 'var(--brand-c)';

  return (
    <div
      className={cn(
        'relative inline-flex flex-col items-center shrink min-w-[48px] w-14 sm:w-20 md:w-24',
        className
      )}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`Goal progress: ${filled} of ${max} milestones (${formatINR(saved)} of ${formatINR(target)})`}
        className="coin-tower w-full h-auto max-w-[96px] overflow-hidden"
      >
        <defs>
          {tone === 'gold' ? (
            <linearGradient id={gradId} x1="0" x2="1">
              <stop offset="0%" stopColor="#FFE9A8" />
              <stop offset="50%" stopColor="#F2C14E" />
              <stop offset="100%" stopColor="#D99A1E" />
            </linearGradient>
          ) : (
            <linearGradient id={gradId} x1="0" x2="1">
              <stop offset="0%" stopColor="var(--brand-c)" />
              <stop offset="55%" stopColor="var(--brand-b)" />
              <stop offset="100%" stopColor="var(--brand-a)" />
            </linearGradient>
          )}
        </defs>
        {Array.from({ length: max }, (_, idx) => {
          const y = 10 + (max - 1 - idx) * gap;
          const on = idx < filled;
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={idx}
              className={on ? 'coin on cursor-pointer' : 'coin'}
              style={{ ['--i' as string]: idx }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <ellipse
                cx={width / 2}
                cy={y + 5}
                rx={isHovered ? 39 : 37}
                ry="7"
                fill={on ? edgeColor : 'var(--hairline)'}
              />
              <ellipse
                cx={width / 2}
                cy={y}
                rx={isHovered ? 39 : 37}
                ry="7"
                fill={on ? `url(#${gradId})` : 'var(--sunken)'}
                stroke={on ? strokeColor : 'var(--control-border)'}
                strokeWidth="1"
              />
            </g>
          );
        })}
      </svg>
      <span className="sr-only">
        {`Goal progress: ${filled} of ${max} milestones (${formatINR(saved)} saved of ${formatINR(target)})`}
      </span>
      {hoveredIdx !== null && (
        <div className="mt-1 rounded-full bg-[var(--panel)] border border-[var(--hairline)] px-2 py-0.5 text-[11px] text-ink-2 clar-num tabular-nums shadow-sm whitespace-nowrap">
          {formatINR(perDisc)} step
        </div>
      )}
    </div>
  );
}
