'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { useFxConfig } from '@/lib/motion';
import { createCachedRectTracker, subscribe } from '@/lib/scheduler';
import { formatHours, formatINR, formatWorkdays } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface TimeRibbonProps {
  hours: number | null | undefined;
  hourlyRate?: number | null;
  amount?: number | null;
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
  const { isFull, isOff } = useFxConfig();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rectTrackerRef = useRef<ReturnType<typeof createCachedRectTracker> | null>(null);

  const safeHours = typeof hours === 'number' && Number.isFinite(hours) && hours > 0 ? hours : 0;
  const safeRate =
    typeof hourlyRate === 'number' && Number.isFinite(hourlyRate) && hourlyRate > 0
      ? hourlyRate
      : 0;
  const totalEarned =
    typeof amount === 'number' && Number.isFinite(amount) && amount > 0
      ? amount
      : safeHours * safeRate;

  const { totalBlocks, stepHours, exactFilledUnits } = useMemo(() => {
    if (safeHours <= 0) {
      return { totalBlocks: 8, stepHours: 1, exactFilledUnits: 0 };
    }
    if (safeHours <= 8) {
      return {
        totalBlocks: 8,
        stepHours: 1,
        exactFilledUnits: Math.max(0.1, Math.min(8, safeHours)),
      };
    }
    if (safeHours <= 40) {
      const step = 4;
      return {
        totalBlocks: 10,
        stepHours: step,
        exactFilledUnits: Math.max(0.2, Math.min(10, safeHours / step)),
      };
    }
    if (safeHours <= 160) {
      const step = hoursPerDay;
      const blocks = Math.max(10, Math.min(20, Math.ceil(safeHours / step)));
      return {
        totalBlocks: blocks,
        stepHours: step,
        exactFilledUnits: Math.max(0.2, Math.min(blocks, safeHours / step)),
      };
    }
    const blocks = 20;
    const step = Math.ceil(safeHours / blocks);
    return {
      totalBlocks: blocks,
      stepHours: step,
      exactFilledUnits: blocks,
    };
  }, [safeHours, hoursPerDay]);

  const filledBlocks = Math.ceil(exactFilledUnits);

  const [scrubIndex, setScrubIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Inertia drag state for Full tier (driven by shared scheduler)
  const inertiaRef = useRef<{
    active: boolean;
    positionPx: number;
    velocityPx: number;
    lastClientX: number;
    lastTime: number;
    trackWidth: number;
  }>({
    active: false,
    positionPx: 0,
    velocityPx: 0,
    lastClientX: 0,
    lastTime: 0,
    trackWidth: 1,
  });

  const activeBlock = scrubIndex !== null ? scrubIndex : filledBlocks;

  const computeAtBlock = useCallback(
    (idx: number) => {
      if (idx <= 0) return { h: 0, earned: 0 };
      if (idx === filledBlocks) {
        return { h: safeHours, earned: totalEarned };
      }
      const h = Number((idx * stepHours).toFixed(1));
      const earned = safeRate > 0 ? Math.round(h * safeRate) : 0;
      return { h, earned };
    },
    [filledBlocks, safeHours, totalEarned, stepHours, safeRate]
  );

  const activeHours = useMemo(() => {
    if (scrubIndex === null) return safeHours;
    return computeAtBlock(scrubIndex).h;
  }, [scrubIndex, safeHours, computeAtBlock]);

  const activeEarned = useMemo(() => {
    if (scrubIndex === null || scrubIndex === filledBlocks) {
      return totalEarned;
    }
    return Math.round(activeHours * safeRate);
  }, [scrubIndex, filledBlocks, totalEarned, activeHours, safeRate]);

  // Cache track bounding rect with ResizeObserver (never read inside rAF)
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const tracker = createCachedRectTracker();
    tracker.observe(el);
    rectTrackerRef.current = tracker;
    return () => {
      tracker.disconnect();
      rectTrackerRef.current = null;
    };
  }, []);

  // Inertia coasting loop via shared scheduler when released in Full tier
  useEffect(() => {
    if (!isFull || !interactive) return;
    let unsub: (() => void) | null = null;

    if (!isDragging && inertiaRef.current.active) {
      unsub = subscribe((_, dt) => {
        const state = inertiaRef.current;
        if (!state.active) return;
        const stepSec = Math.min(0.05, Math.max(0.001, dt / 1000));
        state.positionPx += state.velocityPx * stepSec;
        state.velocityPx *= Math.exp(-9 * stepSec);

        const ratio = Math.max(0, Math.min(1, state.positionPx / Math.max(1, state.trackWidth)));
        const idx = Math.max(1, Math.min(totalBlocks, Math.ceil(ratio * totalBlocks)));
        setScrubIndex(idx);
        const { h, earned } = computeAtBlock(idx);
        onScrub?.(h, earned);

        if (Math.abs(state.velocityPx) < 18 || ratio <= 0 || ratio >= 1) {
          state.active = false;
          state.velocityPx = 0;
          unsub?.();
        }
      });
    }

    return () => {
      unsub?.();
    };
  }, [isDragging, isFull, interactive, totalBlocks, computeAtBlock, onScrub]);

  const updateScrubFromClientX = (clientX: number, recordVelocity = false) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = rectTrackerRef.current?.getRect(el) ?? el.getBoundingClientRect();
    if (rect.width <= 0) return;

    const localX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const ratio = localX / rect.width;
    const idx = Math.max(1, Math.min(totalBlocks, Math.ceil(ratio * totalBlocks)));

    if (recordVelocity) {
      const now = performance.now();
      const prevTime = inertiaRef.current.lastTime;
      const dtSec = prevTime > 0 ? Math.max(0.004, (now - prevTime) / 1000) : 0.016;
      const vx = (clientX - inertiaRef.current.lastClientX) / dtSec;
      inertiaRef.current.positionPx = localX;
      inertiaRef.current.velocityPx = Math.max(-1400, Math.min(1400, vx));
      inertiaRef.current.lastClientX = clientX;
      inertiaRef.current.lastTime = now;
      inertiaRef.current.trackWidth = rect.width;
    }

    const { h, earned } = computeAtBlock(idx);
    setScrubIndex(idx);
    onScrub?.(h, earned);
  };

  const stepScrub = (delta: number) => {
    const base = scrubIndex ?? Math.max(1, filledBlocks);
    const next = Math.max(1, Math.min(totalBlocks, base + delta));
    setScrubIndex(next);
    const { h, earned } = computeAtBlock(next);
    onScrub?.(h, earned);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const stepSize = e.shiftKey ? 5 : 1;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === '+' || e.key === '=') {
      e.preventDefault();
      next = Math.min(totalBlocks, (scrubIndex ?? filledBlocks) + stepSize);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === '-') {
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

  // Handle null/missing work hours safely per API_CONTRACTS.md
  if (hours === null || hours === undefined || !Number.isFinite(hours) || hours <= 0) {
    return (
      <div className={cn('space-y-2 rounded-2xl border border-[var(--hairline)] bg-[var(--sunken)]/60 p-4', className)}>
        <p className="text-sm font-medium text-ink">
          Work-hour cost unavailable until hourly earnings are added.
        </p>
        <p className="text-xs text-ink-3">
          Shown as {hoursPerDay}-hour working days once your hourly rate is set.
        </p>
      </div>
    );
  }

  const readoutText =
    activeEarned > 0
      ? `${formatHours(activeHours)}, ${formatINR(activeEarned)} earned`
      : formatHours(activeHours);

  const shouldAnimate = animate && !isOff;

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-ink clar-num tabular-nums">
          {readoutText}
        </p>
        <p className="text-xs text-ink-2 clar-num tabular-nums">
          {formatWorkdays(safeHours, hoursPerDay)}
          {scrubIndex !== null ? ' (inspecting)' : ''}
        </p>
      </div>

      {/* 3D CSS perspective day slabs track */}
      <div
        ref={trackRef}
        data-cursor={interactive ? 'ribbon' : undefined}
        role={interactive ? 'slider' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={
          interactive
            ? `Work-hour time ribbon: ${formatHours(safeHours)} (${formatWorkdays(safeHours, hoursPerDay)}). Shown as ${hoursPerDay}-hour working days. Drag or use arrow keys to inspect.`
            : undefined
        }
        aria-valuemin={interactive ? 1 : undefined}
        aria-valuemax={interactive ? totalBlocks : undefined}
        aria-valuenow={interactive ? Math.max(1, activeBlock) : undefined}
        aria-valuetext={interactive ? readoutText : undefined}
        onKeyDown={interactive ? handleKeyDown : undefined}
        onPointerDown={
          interactive
            ? (e) => {
                inertiaRef.current.active = false;
                inertiaRef.current.lastClientX = e.clientX;
                inertiaRef.current.lastTime = performance.now();
                setIsDragging(true);
                e.currentTarget.setPointerCapture(e.pointerId);
                updateScrubFromClientX(e.clientX, true);
              }
            : undefined
        }
        onPointerMove={
          interactive
            ? (e) => {
                if (isDragging) {
                  updateScrubFromClientX(e.clientX, true);
                }
              }
            : undefined
        }
        onPointerUp={
          interactive
            ? (e) => {
                if (isDragging) {
                  setIsDragging(false);
                  if (isFull && Math.abs(inertiaRef.current.velocityPx) > 40) {
                    inertiaRef.current.active = true;
                  }
                  try {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                }
              }
            : undefined
        }
        onPointerCancel={
          interactive
            ? () => {
                setIsDragging(false);
                inertiaRef.current.active = false;
              }
            : undefined
        }
        className={cn(
          'flex gap-1.5 py-2.5 px-1.5 rounded-xl select-none',
          'bg-[var(--sunken)]/55 border border-[var(--hairline)]',
          interactive && 'touch-none cursor-ew-resize'
        )}
        style={{ perspective: '700px' }}
      >
        {Array.from({ length: totalBlocks }, (_, idx) => {
          const blockNum = idx + 1;
          const isScrubbing = scrubIndex !== null;
          const fillFraction = isScrubbing
            ? blockNum <= scrubIndex
              ? 1
              : 0
            : Math.max(0, Math.min(1, exactFilledUnits - idx));
          const highlighted = fillFraction > 0;
          const isWeekBoundary =
            stepHours === hoursPerDay && blockNum < totalBlocks && blockNum % 5 === 0;

          return (
            <div
              key={idx}
              aria-hidden="true"
              data-active={scrubIndex === blockNum ? 'true' : 'false'}
              className={cn(
                'ribbon-seg',
                isWeekBoundary && 'mr-1.5',
                scrubIndex === blockNum &&
                  'ring-2 ring-[var(--brand-btn)] ring-offset-1 ring-offset-canvas'
              )}
              style={{
                transform:
                  scrubIndex === blockNum
                    ? 'translateY(-4px) rotateX(10deg)'
                    : 'rotateX(12deg)',
              }}
            >
              {highlighted && (
                <div
                  className="ribbon-fill"
                  data-animate={shouldAnimate ? 'true' : 'false'}
                  style={{
                    ['--i' as string]: Math.min(idx, 11),
                    ['--fill' as string]: fillFraction,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Explicit assumption + accessible arrow & +/- keyboard buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2 clar-num tabular-nums">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{stepHours === 1 ? '1h per slab' : `${stepHours}h per slab`}</span>
          <span className="text-ink-3">shown as {hoursPerDay}-hour working days</span>
        </div>

        {interactive && (
          <div className="flex items-center gap-1" role="group" aria-label="Adjust inspected work-hour slab">
            <button
              type="button"
              onClick={() => stepScrub(-1)}
              disabled={(scrubIndex ?? filledBlocks) <= 1}
              aria-label="Inspect previous work-hour slab"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--control-border)] bg-[var(--panel)] text-ink hover:border-[var(--brand-btn)] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => stepScrub(-1)}
              disabled={(scrubIndex ?? filledBlocks) <= 1}
              aria-label="Decrease inspected work hours"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--control-border)] bg-[var(--panel)] text-ink hover:border-[var(--brand-btn)] disabled:opacity-40"
            >
              <Minus className="h-3 w-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => stepScrub(1)}
              disabled={(scrubIndex ?? filledBlocks) >= totalBlocks}
              aria-label="Increase inspected work hours"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--control-border)] bg-[var(--panel)] text-ink hover:border-[var(--brand-btn)] disabled:opacity-40"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => stepScrub(1)}
              disabled={(scrubIndex ?? filledBlocks) >= totalBlocks}
              aria-label="Inspect next work-hour slab"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--control-border)] bg-[var(--panel)] text-ink hover:border-[var(--brand-btn)] disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {scrubIndex !== null && (
              <button
                type="button"
                onClick={() => {
                  setScrubIndex(null);
                  onScrub?.(safeHours, totalEarned);
                }}
                aria-label="Reset inspected work hours to purchase total"
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--control-border)] bg-[var(--panel)] px-2 text-[11px] font-medium text-ink hover:border-[var(--brand-btn)]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
