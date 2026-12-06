'use client';

import React, { useEffect, useState } from 'react';
import { Label } from '@/components/ui/label';
import { formatINR, formatINREditable, formatNumberIN } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface AmountInputProps {
  id?: string;
  name?: string;
  label?: string;
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  quickChips?: number[];
  disabled?: boolean;
  autoFocus?: boolean;
  size?: 'md' | 'lg';
  className?: string;
}

export function AmountInput({
  id = 'amount',
  name = 'amount',
  label,
  value,
  onChange,
  onBlur,
  error,
  placeholder = '2,500',
  quickChips,
  disabled = false,
  autoFocus = false,
  size = 'lg',
  className,
}: AmountInputProps) {
  const [display, setDisplay] = useState<string>(() =>
    typeof value === 'number' && Number.isFinite(value) && value > 0
      ? formatNumberIN(value)
      : ''
  );

  useEffect(() => {
    const nextFormatted =
      typeof value === 'number' && Number.isFinite(value) && value > 0
        ? formatNumberIN(value)
        : '';
    if (nextFormatted !== display) {
      setDisplay(nextFormatted);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Reject negatives and non-digits; apply en-IN grouping immediately
    const digitsOnly = raw.replace(/[^0-9]/g, '');
    if (!digitsOnly) {
      setDisplay('');
      onChange(null);
      return;
    }
    const num = Number(digitsOnly);
    if (!Number.isFinite(num) || num <= 0) {
      setDisplay('');
      onChange(null);
      return;
    }
    const capped = Math.min(num, 10_000_000);
    setDisplay(formatINREditable(String(capped)));
    onChange(capped);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E' || e.key === '.') {
      e.preventDefault();
    }
  };

  return (
    <div className={cn('space-y-2.5', className)}>
      {label && (
        <Label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </Label>
      )}
      <div className="relative">
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-medium select-none',
            size === 'lg' ? 'text-xl' : 'text-base'
          )}
        >
          ₹
        </span>
        <input
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus}
          disabled={disabled}
          value={display}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onBlur={onBlur}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            'w-full rounded-[10px] border bg-card text-foreground tabular-nums placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50',
            size === 'lg'
              ? 'h-14 pl-9 pr-4 text-2xl font-semibold'
              : 'h-11 pl-8 pr-3.5 text-base font-medium',
            error ? 'border-[var(--verdict-reflect)]' : 'border-input focus:border-ring'
          )}
        />
      </div>

      {quickChips && quickChips.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Quick amount choices">
          {quickChips.map((chip) => {
            const active = value === chip;
            return (
              <button
                key={chip}
                type="button"
                disabled={disabled}
                onClick={() => onChange(chip)}
                className={cn(
                  'min-h-[40px] px-3.5 py-1.5 rounded-full text-sm font-medium tabular-nums border transition-colors',
                  active
                    ? 'border-[var(--clarity)] bg-[var(--clarity)]/10 text-[var(--clarity)]'
                    : 'border-input bg-card text-foreground hover:border-foreground/50'
                )}
              >
                {formatINR(chip)}
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-sm text-[var(--verdict-reflect)] font-medium"
        >
          {error}
        </p>
      )}
    </div>
  );
}
