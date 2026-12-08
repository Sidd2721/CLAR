'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatMonthYear } from '@/lib/format';
import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export function toMonthParam(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export interface MonthStepperProps {
  year: number;
  month: number; // 1-12
  onChange: (year: number, month: number) => void;
  minYear?: number;
  maxDate?: Date;
  disabled?: boolean;
  className?: string;
}

export function MonthStepper({
  year,
  month,
  onChange,
  minYear = 2020,
  maxDate,
  disabled = false,
  className,
}: MonthStepperProps) {
  const { fx } = useFxConfig();
  const [direction, setDirection] = useState<-1 | 1>(1);
  const referenceMax = maxDate ?? new Date();
  const maxYear = referenceMax.getFullYear();
  const maxMonth = referenceMax.getMonth() + 1;

  const isAtMin = year <= minYear && month <= 1;
  const isAtMax = year > maxYear || (year === maxYear && month >= maxMonth);

  const stepMonth = (delta: -1 | 1) => {
    if (disabled) return;
    if (delta === -1 && isAtMin) return;
    if (delta === 1 && isAtMax) return;

    let nextMonth = month + delta;
    let nextYear = year;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }

    if (nextYear > maxYear || (nextYear === maxYear && nextMonth > maxMonth)) {
      return;
    }
    if (nextYear < minYear) {
      return;
    }
    setDirection(delta);
    onChange(nextYear, nextMonth);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepMonth(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepMonth(1);
    }
  };

  const transition = getMotionTransition('liquid', fx);
  const monthKey = toMonthParam(year, month);

  return (
    <div
      role="group"
      aria-label="Choose month"
      data-spot=""
      onKeyDown={handleKeyDown}
      className={cn(
        'flow-border inline-flex items-center justify-between gap-2 rounded-[16px] bg-[var(--panel)] p-1.5 shadow-[var(--shadow-sm)] transition-shadow duration-150 hover:shadow-[var(--shadow-md)]',
        className
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => stepMonth(-1)}
        disabled={disabled || isAtMin}
        aria-label="Previous month"
        className="min-h-[44px] min-w-[44px] rounded-[10px]"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </Button>

      <div className="relative min-w-[164px] overflow-hidden rounded-[10px] bg-[var(--sunken)]/70 px-3 py-1.5 text-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={monthKey}
            aria-live="polite"
            initial={
              fx === 'off'
                ? false
                : fx === 'lite'
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 18 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              fx === 'off'
                ? undefined
                : fx === 'lite'
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * -18 }
            }
            transition={transition}
            className="clar-num block text-base font-medium text-[var(--ink)] tabular-nums"
          >
            {formatMonthYear(year, month)}
          </motion.span>
        </AnimatePresence>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => stepMonth(1)}
        disabled={disabled || isAtMax}
        aria-label="Next month"
        className="min-h-[44px] min-w-[44px] rounded-[10px]"
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </Button>
    </div>
  );
}
