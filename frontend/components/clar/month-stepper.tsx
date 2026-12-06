'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatMonthYear } from '@/lib/format';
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

  return (
    <div
      role="group"
      aria-label="Choose month"
      onKeyDown={handleKeyDown}
      className={cn(
        'inline-flex items-center justify-between gap-2 rounded-[16px] border border-border bg-card p-1.5',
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

      <span
        aria-live="polite"
        className="min-w-[160px] text-center text-base font-medium text-foreground tabular-nums px-2"
      >
        {formatMonthYear(year, month)}
      </span>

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
