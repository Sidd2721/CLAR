'use client';

import { useState } from 'react';
import { formatINR } from '@/lib/format';

export function CoinTower({
  saved,
  target,
  max = 12,
}: {
  saved: number;
  target: number;
  max?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const safeTarget = Math.max(target, 1);
  const filled = Math.max(0, Math.min(max, Math.round((saved / safeTarget) * max)));
  const perDisc = Math.round(safeTarget / max);
  const gap = 9;
  const width = 96;
  const height = max * gap + 22;

  return (
    <div className="relative inline-flex flex-col items-center shrink-0">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Goal progress: ${filled} of ${max} coins (${formatINR(saved)} of ${formatINR(target)})`}
        className="coin-tower w-24 h-auto overflow-visible"
      >
        <defs>
          <linearGradient id="clarGoldGrad" x1="0" x2="1">
            <stop offset="0%" stopColor="#FFE9A8" />
            <stop offset="50%" stopColor="#F5C451" />
            <stop offset="100%" stopColor="#D99A1E" />
          </linearGradient>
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
                rx={isHovered ? 42 : 40}
                ry="7"
                fill={on ? '#B9801A' : 'var(--line-strong)'}
              />
              <ellipse
                cx={width / 2}
                cy={y}
                rx={isHovered ? 42 : 40}
                ry="7"
                fill={on ? 'url(#clarGoldGrad)' : 'var(--canvas-2)'}
                stroke={on ? '#FFE9A8' : 'var(--line)'}
                strokeWidth="1"
              />
            </g>
          );
        })}
      </svg>
      <span className="sr-only">
        {`Goal progress: ${filled} of ${max} coins (${formatINR(saved)} saved of ${formatINR(target)})`}
      </span>
      {hoveredIdx !== null && (
        <div className="mt-1 rounded-full bg-surface border border-line px-2 py-0.5 text-[11px] text-ink-2 tabular-nums shadow-sm">
          {formatINR(perDisc)} step
        </div>
      )}
    </div>
  );
}
