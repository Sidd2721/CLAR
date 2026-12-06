'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { formatHours, formatINR, formatWorkdays } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface TimeRibbonProps {
  hours: number;
  hourlyRate: number;
  amount?: number;
  hoursPerDay?: number;
  animate?: boolean;
  interactive?: boolean;
  onScrub?: (hoursAtPoint: number, earnedAtPoint: number) => void;
  className?: string;
}

export function TimeRibbon({
  hours,
  hourlyRate,
  amount,
  hoursPerDay = 8,
  animate = true,
  interactive = true,
  onScrub,
  className,
}: TimeRibbonProps) {
  const prefersReducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const readoutRef = useRef<HTMLParagraphElement | null>(null);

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

  const computeAtBlock = (idx: number) => {
    if (idx <= 0) return { h: 0, earned: 0 };
    if (idx === filledBlocks) {
      return { h: safeHours, earned: totalEarned };
    }
    const h = Number((idx * stepHours).toFixed(1));
    const earned = Math.round(h * safeRate);
    return { h, earned };
  };

  const activeHours = useMemo(() => {
    if (scrubIndex === null) return safeHours;
    return computeAtBlock(scrubIndex).h;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrubIndex, filledBlocks, safeHours, stepHours]);

  const activeEarned = useMemo(() => {
    if (scrubIndex === null || scrubIndex === filledBlocks) {
      return totalEarned;
    }
    return Math.round(activeHours * safeRate);
  }, [scrubIndex, filledBlocks, totalEarned, activeHours, safeRate]);

  const readoutText = `${formatHours(activeHours)}, ${formatINR(activeEarned)} earned`;

  useEffect(() => {
    if (readoutRef.current) {
      readoutRef.current.textContent = readoutText;
    }
  }, [readoutText]);

  const updateScrubFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const idx = Math.max(1, Math.min(totalBlocks, Math.ceil(ratio * totalBlocks)));
    const { h, earned } = computeAtBlock(idx);

    if (readoutRef.current) {
      readoutRef.current.textContent = `${formatHours(h)}, ${formatINR(earned)} earned`;
    }
    setScrubIndex(idx);
    onScrub?.(h, earned);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const stepSize = e.shiftKey ? 5 : 1;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      next = Math.min(totalBlocks, (scrubIndex ?? filledBlocks) + stepSize);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      next = Math.max(1, (scrubIndex ?? filledBlocks) - stepSize);
    } else if (e.key === 'Home') {
      e.preventDefault();
      next = 1;
    } else if (e.key === 'End') {
      e.preventDefault();
      next = totalBlocks;
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setScrubIndex(null);
      return;
    }

    if (next !== null) {
      setScrubIndex(next);
      const { h, earned } = computeAtBlock(next);
      onScrub?.(h, earned);
    }
  };

  return (
    <div className={cn('space-y-2.5', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p ref={readoutRef} className="text-sm font-semibold text-ink tabular-nums">
          {readoutText}
        </p>
        <p className="text-xs text-ink-2 tabular-nums">
          {safeHours > 0 ? formatWorkdays(safeHours, hoursPerDay) : '0 workdays'}
          {scrubIndex !== null ? ' (inspecting)' : ''}
        </p>
      </div>

      <div
        ref={trackRef}
        data-cursor={interactive ? 'scrub' : undefined}
        role={interactive ? 'slider' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={
          interactive
            ? 'Spend shown in working blocks. Use arrow keys or drag to inspect hours earned.'
            : undefined
        }
        aria-valuemin={interactive ? 1 : undefined}
        aria-valuemax={interactive ? totalBlocks : undefined}
        aria-valuenow={interactive ? Math.max(1, activeBlock) : undefined}
        aria-valuetext={interactive ? readoutText : undefined}
        onKeyDown={interactive ? handleKeyDown : undefined}
        onBlur={interactive ? () => setScrubIndex(null) : undefined}
        onPointerDown={
          interactive
            ? (e) => {
                setIsDragging(true);
                e.currentTarget.setPointerCapture(e.pointerId);
                updateScrubFromClientX(e.clientX);
              }
            : undefined
        }
        onPointerMove={
          interactive
            ? (e) => {
                if (isDragging || e.pointerType === 'mouse') {
                  updateScrubFromClientX(e.clientX);
                }
              }
            : undefined
        }
        onPointerUp={
          interactive
            ? (e) => {
                if (isDragging) {
                  setIsDragging(false);
                  try {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                }
              }
            : undefined
        }
        onPointerLeave={
          interactive
            ? () => {
                if (!isDragging) {
                  setScrubIndex(null);
                }
              }
            : undefined
        }
        className={cn(
          'flex gap-1.5 py-2 px-1 rounded-xl select-none',
          interactive && 'touch-none cursor-ew-resize'
        )}
      >
        {Array.from({ length: totalBlocks }, (_, idx) => {
          const blockNum = idx + 1;
          const isFilled = blockNum <= filledBlocks;
          const isScrubActive = scrubIndex !== null && blockNum <= scrubIndex;
          const highlighted = scrubIndex !== null ? isScrubActive : isFilled;
          const isWeekBoundary =
            stepHours === hoursPerDay && blockNum < totalBlocks && blockNum % 5 === 0;
          const shouldAnimate = animate && !prefersReducedMotion && highlighted;

          return (
            <div
              key={idx}
              aria-hidden="true"
              data-active={scrubIndex === blockNum ? 'true' : 'false'}
              className={cn(
                'ribbon-seg',
                isWeekBoundary && 'mr-1.5',
                scrubIndex === blockNum && 'ring-2 ring-[var(--brand)] ring-offset-1 ring-offset-canvas'
              )}
            >
              {highlighted && (
                <div
                  className="ribbon-fill"
                  data-animate={shouldAnimate ? 'true' : 'false'}
                  style={{ ['--i' as string]: Math.min(idx, 7), ['--fill' as string]: 1 }}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-ink-3 tabular-nums">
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
