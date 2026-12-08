'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import type { DateRange } from 'react-day-picker';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  addDaysIST,
  formatDateIN,
  formatDateShortIN,
  isValidISODate,
  lastMonthRangeIST,
  parseISODate,
  startOfMonthIST,
  todayIST,
  toISODate,
} from '@/lib/dates';
import { cn } from '@/lib/utils';

const LazyCalendar = dynamic(
  () => import('@/components/ui/calendar').then((m) => m.Calendar),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="h-[300px] w-[280px] animate-pulse rounded-md bg-muted"
        aria-label="Loading calendar"
      />
    ),
  }
);

export interface DateRangeValue {
  from: string;
  to: string;
}

export interface DateRangePickerProps {
  value: DateRangeValue | null;
  onChange: (value: DateRangeValue | null) => void;
  min?: string;
  max?: string;
  label?: string;
  placeholder?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

interface RangePreset {
  label: string;
  range: DateRangeValue;
}

function getRangePresets(): RangePreset[] {
  const today = todayIST();
  return [
    { label: 'Today', range: { from: today, to: today } },
    { label: 'Last 7 days', range: { from: addDaysIST(today, -6), to: today } },
    { label: 'Last 30 days', range: { from: addDaysIST(today, -29), to: today } },
    { label: 'This month', range: { from: startOfMonthIST(today), to: today } },
    { label: 'Last month', range: lastMonthRangeIST(today) },
  ];
}

export function DateRangePicker({
  value,
  onChange,
  min,
  max,
  label = 'Date range',
  placeholder = 'Custom range',
  id,
  disabled = false,
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [isMobile, setIsMobile] = React.useState(false);
  const [draftRange, setDraftRange] = React.useState<DateRange | undefined>(
    value && isValidISODate(value.from) && isValidISODate(value.to)
      ? { from: parseISODate(value.from), to: parseISODate(value.to) }
      : undefined
  );
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (value && isValidISODate(value.from) && isValidISODate(value.to)) {
      setDraftRange({ from: parseISODate(value.from), to: parseISODate(value.to) });
    } else {
      setDraftRange(undefined);
    }
  }, [value]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const minDate = isValidISODate(min) ? parseISODate(min) : undefined;
  const maxDate = isValidISODate(max) ? parseISODate(max) : undefined;
  const disabledMatcher = React.useMemo(() => {
    const matchers: Array<{ before: Date } | { after: Date }> = [];
    if (minDate) matchers.push({ before: minDate });
    if (maxDate) matchers.push({ after: maxDate });
    return matchers.length > 0 ? matchers : undefined;
  }, [minDate, maxDate]);

  const presets = React.useMemo(() => getRangePresets(), []);

  const handleRangeSelect = (next: DateRange | undefined) => {
    setDraftRange(next);
    if (next?.from && next?.to) {
      const fromIso = toISODate(next.from);
      const toIso = toISODate(next.to);
      onChange({ from: fromIso, to: toIso });
      setOpen(false);
    }
  };

  const handlePreset = (range: DateRangeValue) => {
    onChange(range);
    setOpen(false);
  };

  const handleClear = () => {
    setDraftRange(undefined);
    onChange(null);
    setOpen(false);
  };

  const activeText =
    value && isValidISODate(value.from) && isValidISODate(value.to)
      ? value.from === value.to
        ? formatDateIN(value.from)
        : `${formatDateShortIN(value.from)} – ${formatDateIN(value.to)}`
      : placeholder;

  const calendarBody = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Range presets">
        {presets.map((p) => {
          const isActive =
            value?.from === p.range.from && value?.to === p.range.to;
          return (
            <Button
              key={p.label}
              type="button"
              size="sm"
              variant={isActive ? 'default' : 'outline'}
              onClick={() => handlePreset(p.range)}
              className="min-h-[36px] text-xs"
            >
              {p.label}
            </Button>
          );
        })}
      </div>

      <LazyCalendar
        mode="range"
        selected={draftRange}
        onSelect={handleRangeSelect}
        defaultMonth={
          draftRange?.from ?? parseISODate(todayIST())
        }
        weekStartsOn={0}
        disabled={disabledMatcher}
        labels={{
          labelDayButton: (date) =>
            date.toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }),
        }}
        className="p-0 [--cell-size:44px] sm:[--cell-size:36px]"
        classNames={{
          day_button: 'min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px]',
          today:
            'ring-2 ring-ring ring-inset rounded-md bg-transparent text-foreground',
          range_start: 'bg-primary text-primary-foreground rounded-l-md',
          range_end: 'bg-primary text-primary-foreground rounded-r-md',
          range_middle: 'bg-primary/15 text-foreground rounded-none',
        }}
      />

      <div className="flex items-center justify-between border-t border-border pt-2">
        <span className="text-xs text-muted-foreground">
          {draftRange?.from && !draftRange?.to
            ? `From ${formatDateShortIN(toISODate(draftRange.from))} — pick end date`
            : 'Pick start and end dates'}
        </span>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="text-xs text-muted-foreground"
          >
            <X className="mr-1 h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );

  const triggerButton = (
    <Button
      ref={triggerRef}
      id={id}
      type="button"
      variant={value ? 'secondary' : 'outline'}
      disabled={disabled}
      onClick={() => isMobile && setOpen(true)}
      aria-label={`${label}: ${activeText}`}
      aria-expanded={open}
      className={cn(
        'min-h-[44px] justify-start gap-2 font-normal bg-card text-foreground hover:bg-muted/60 hover:text-foreground',
        !value && 'text-muted-foreground',
        className
      )}
    >
      <CalendarIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{activeText}</span>
    </Button>
  );

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      {isMobile ? (
        <>
          {triggerButton}
          <Sheet
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (!next) {
                requestAnimationFrame(() => triggerRef.current?.focus());
              }
            }}
          >
            <SheetContent side="bottom" className="rounded-t-2xl px-4 pb-6 pt-4">
              <SheetHeader className="pb-2">
                <SheetTitle className="text-base">{label}</SheetTitle>
              </SheetHeader>
              {calendarBody}
            </SheetContent>
          </Sheet>
        </>
      ) : (
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) {
              requestAnimationFrame(() => triggerRef.current?.focus());
            }
          }}
        >
          <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
          <PopoverContent
            align="start"
            collisionPadding={16}
            sticky="always"
            aria-label={label}
            className="w-auto"
          >
            {calendarBody}
          </PopoverContent>
        </Popover>
      )}

      {value && isValidISODate(value.from) && isValidISODate(value.to) && (
        <Badge variant="secondary" className="gap-1.5 py-1 pl-2.5 pr-1.5 text-xs">
          <span>
            {value.from === value.to
              ? formatDateIN(value.from)
              : `${formatDateShortIN(value.from)} – ${formatDateIN(value.to)}`}
          </span>
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear date range"
            className="rounded-full p-0.5 hover:bg-muted"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      )}
    </div>
  );
}
