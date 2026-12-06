'use client';

import React, { useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { formatHours, formatINR, formatWorkdays } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface TimeRibbonProps {
  hours: number;
  hourlyRate: number;
  amount?: number;
  hoursPerDay?: number;
  animate?: boolean;
  onScrub?: (hoursAtPoint: number, earnedAtPoint: number) => void;
  className?: string;
}

export function TimeRibbon({
  hours,
  hourlyRate,
  amount,
  hoursPerDay = 8,
  animate = true,
  onScrub,
  className,
}: TimeRibbonProps) {
  const prefersReducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const safeHours = Number.isFinite(hours) && hours > 0 ? hours : 0;
  const safeRate = Number.isFinite(hourlyRate) && hourlyRate > 0 ? hourlyRate : 0;
  const totalEarned =
    typeof amount === 'number' && Number.isFinite(amount) && amount > 0
      ? amount
      : safeHours * safeRate;

  const { totalBlocks, stepHours, filledBlocks } = useMemo(() => {
    if (safeHours <= 0) {
      return { totalBlocks: 8, stepHours: 1, filledBlocks: 0 };
    }
    if (safeHours <= 8) {
      return {
        totalBlocks: 8,
        stepHours: 1,
        filledBlocks: Math.max(1, Math.min(8, Math.round(safeHours))),
      };
    }
    if (safeHours <= 40) {
      const step = 4;
      const filled = Math.max(1, Math.min(10, Math.round(safeHours / step)));
      return { totalBlocks: 10, stepHours: step, filledBlocks: filled };
    }
    if (safeHours <= 160) {
      const step = hoursPerDay;
      const blocks = Math.max(10, Math.min(20, Math.ceil(safeHours / step)));
      const filled = Math.max(1, Math.min(blocks, Math.round(safeHours / step)));
      return { totalBlocks: blocks, stepHours: step, filledBlocks: filled };
    }
    const blocks = 20;
    const step = Math.ceil(safeHours / blocks);
    return { totalBlocks: blocks, stepHours: step, filledBlocks: blocks };
  }, [safeHours, hoursPerDay]);

  const [scrubIndex, setScrubIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeBlock = scrubIndex !== null ? scrubIndex : filledBlocks;

  const activeHours = useMemo(() => {
    if (scrubIndex === null) return safeHours;
    if (scrubIndex === 0) return 0;
    if (scrubIndex === filledBlocks) return safeHours;
    return Number((scrubIndex * stepHours).toFixed(1));
  }, [scrubIndex, filledBlocks, safeHours, stepHours]);

  const activeEarned = useMemo(() => {
    if (scrubIndex === null || scrubIndex === filledBlocks) {
      return totalEarned;
    }
    return Math.round(activeHours * safeRate);
  }, [scrubIndex, filledBlocks, totalEarned, activeHours, safeRate]);

  const readoutText = `${formatHours(activeHours)}, ${formatINR(activeEarned)} earned`;

  const updateScrubFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const idx = Math.max(1, Math.min(totalBlocks, Math.ceil(ratio * totalBlocks)));
    setScrubIndex(idx);
    const h = idx === filledBlocks ? safeHours : Number((idx * stepHours).toFixed(1));
    const e = idx === filledBlocks ? totalEarned : Math.round(h * safeRate);
    onScrub?.(h, e);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      next = Math.min(totalBlocks, (scrubIndex ?? filledBlocks) + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      next = Math.max(1, (scrubIndex ?? filledBlocks) - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      next = 1;
    } else if (e.key === 'End') {
      e.preventDefault();
      next = filledBlocks || totalBlocks;
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setScrubIndex(null);
      return;
    }

    if (next !== null) {
      setScrubIndex(next);
      const h = next === filledBlocks ? safeHours : Number((next * stepHours).toFixed(1));
      const earned = next === filledBlocks ? totalEarned : Math.round(h * safeRate);
      onScrub?.(h, earned);
    }
  };

  return (
    <div className={cn('space-y-2.5', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-foreground tabular-nums">
          {readoutText}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {safeHours > 0 ? formatWorkdays(safeHours, hoursPerDay) : '0 workdays'}
          {scrubIndex !== null ? ' (scrubbing)' : ''}
        </p>
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Spend shown in working blocks. Use left and right arrow keys to inspect hours earned."
        aria-valuemin={1}
        aria-valuemax={totalBlocks}
        aria-valuenow={Math.max(1, activeBlock)}
        aria-valuetext={readoutText}
        onKeyDown={handleKeyDown}
        onBlur={() => setScrubIndex(null)}
        onPointerDown={(e) => {
          setIsDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          updateScrubFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (isDragging || e.pointerType === 'mouse') {
            updateScrubFromClientX(e.clientX);
          }
        }}
        onPointerUp={(e) => {
          if (isDragging) {
            setIsDragging(false);
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // ignore
            }
          }
        }}
        onPointerLeave={() => {
          if (!isDragging) {
            setScrubIndex(null);
          }
        }}
        className="grid gap-1.5 py-2 px-1 rounded-[10px] select-none touch-none cursor-ew-resize focus-visible:outline-2 focus-visible:outline-ring"
        style={{
          gridTemplateColumns: `repeat(${totalBlocks}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: totalBlocks }, (_, idx) => {
          const blockNum = idx + 1;
          const isFilled = blockNum <= filledBlocks;
          const isScrubActive = scrubIndex !== null && blockNum <= scrubIndex;
          const highlighted = scrubIndex !== null ? isScrubActive : isFilled;

          const shouldAnimate = animate && !prefersReducedMotion && isFilled;

          return (
            <motion.div
              key={idx}
              initial={shouldAnimate ? { opacity: 0.2, scaleY: 0.65 } : false}
              animate={{ opacity: 1, scaleY: 1 }}
              transition={
                shouldAnimate
                  ? {
                      duration: 0.22,
                      delay: idx * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }
                  : { duration: 0.1 }
              }
              className={cn(
                'h-8 rounded-[4px] border transition-colors duration-150 origin-bottom',
                highlighted
                  ? 'bg-[var(--clarity-bright)] border-transparent'
                  : 'bg-muted/70 border-border',
                scrubIndex === blockNum && 'ring-2 ring-[var(--clarity)] ring-offset-1 ring-offset-background'
              )}
              aria-hidden="true"
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
        <span>{stepHours === 1 ? '1h per block' : `${stepHours}h per block`}</span>
        <span>
          {totalBlocks * stepHours >= hoursPerDay
            ? `${Math.round((totalBlocks * stepHours) / hoursPerDay)} workdays shown`
            : `${totalBlocks} hours shown`}
        </span>
      </div>
    </div>
  );
}
