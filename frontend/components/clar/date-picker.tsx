'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  addDaysIST,
  endOfMonthIST,
  formatDateIN,
  isValidISODate,
  parseISODate,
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

export interface DatePreset {
  label: string;
  value: string;
}

export interface DatePickerProps {
  value: string | null;
  onChange: (value: string | null) => void;
  min?: string;
  max?: string;
  presets?: DatePreset[];
  label?: string;
  placeholder?: string;
  error?: string | null;
  clearable?: boolean;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export function getPlannedDatePresets(): DatePreset[] {
  const today = todayIST();
  return [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDaysIST(today, 1) },
    { label: 'In 7 days', value: addDaysIST(today, 7) },
    { label: 'End of this month', value: endOfMonthIST(today) },
  ];
}

export function DatePicker({
  value,
  onChange,
  min,
  max,
  presets,
  label,
  placeholder = 'Pick a date',
  error,
  clearable = false,
  id,
  disabled = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [isMobile, setIsMobile] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const selectedDate = isValidISODate(value) ? parseISODate(value) : undefined;
  const minDate = isValidISODate(min) ? parseISODate(min) : undefined;
  const maxDate = isValidISODate(max) ? parseISODate(max) : undefined;

  const disabledMatcher = React.useMemo(() => {
    const matchers: Array<{ before: Date } | { after: Date }> = [];
    if (minDate) matchers.push({ before: minDate });
    if (maxDate) matchers.push({ after: maxDate });
    return matchers.length > 0 ? matchers : undefined;
  }, [minDate, maxDate]);

  const handleSelect = (d: Date | undefined) => {
    if (!d) return;
    onChange(toISODate(d));
    setOpen(false);
  };

  const handlePreset = (val: string) => {
    onChange(val);
    setOpen(false);
  };

  const displayText = isValidISODate(value) ? formatDateIN(value) : placeholder;

  const calendarBody = (
    <div className="space-y-3">
      {presets && presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Date presets">
          {presets.map((p) => {
            const active = value === p.value;
            return (
              <Button
                key={p.label}
                type="button"
                size="sm"
                variant={active ? 'default' : 'outline'}
                onClick={() => handlePreset(p.value)}
                className="min-h-[36px] text-xs"
              >
                {p.label}
              </Button>
            );
          })}
        </div>
      )}

      <LazyCalendar
        mode="single"
        selected={selectedDate}
        onSelect={handleSelect}
        defaultMonth={selectedDate ?? minDate ?? parseISODate(todayIST())}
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
          selected:
            'bg-primary text-primary-foreground rounded-md hover:bg-primary hover:text-primary-foreground',
        }}
      />

      {clearable && value && (
        <div className="flex justify-end border-t border-border pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
            className="text-xs text-muted-foreground"
          >
            <X className="mr-1 h-3.5 w-3.5" />
            Clear date
          </Button>
        </div>
      )}
    </div>
  );

  const triggerButton = (
    <Button
      ref={triggerRef}
      id={id}
      type="button"
      variant="outline"
      disabled={disabled}
      onClick={() => isMobile && setOpen(true)}
      aria-label={
        label
          ? `${label}: ${isValidISODate(value) ? formatDateIN(value) : placeholder}`
          : displayText
      }
      aria-expanded={open}
      className={cn(
        'min-h-[44px] w-full justify-start gap-2 text-left font-normal bg-card text-foreground hover:bg-muted/60 hover:text-foreground',
        !isValidISODate(value) && 'text-muted-foreground',
        error && 'border-destructive',
        className
      )}
    >
      <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="truncate">{displayText}</span>
    </Button>
  );

  return (
    <div className="space-y-1.5">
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
                <SheetTitle className="text-base">{label || 'Pick a date'}</SheetTitle>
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
            aria-label={label || 'Pick a date'}
            className="w-auto"
          >
            {calendarBody}
          </PopoverContent>
        </Popover>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
