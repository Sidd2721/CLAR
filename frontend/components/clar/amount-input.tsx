'use client';

import React, { useEffect, useState } from 'react';
import { Label } from '@/components/ui/label';
import { formatINR, formatINREditable, formatNumberIN } from '@/lib/format';
import { parseIndianAmount } from '@/lib/amount-parser';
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
  const [rawText, setRawText] = useState<string>(() =>
    typeof value === 'number' && Number.isFinite(value) && value > 0
      ? formatNumberIN(value)
      : ''
  );
  const [shorthandHint, setShorthandHint] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    const parsedCurrent = rawText ? parseIndianAmount(rawText) : { ok: false, value: null, usedShorthand: false };
    if (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value > 0
    ) {
      if (!parsedCurrent.ok || parsedCurrent.value !== value) {
        setRawText(formatNumberIN(value));
        setShorthandHint(null);
        setParseError(null);
      }
    } else if (!rawText) {
      setShorthandHint(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!raw.trim()) {
      setRawText('');
      setShorthandHint(null);
      setParseError(null);
      onChange(null);
      return;
    }

    // If purely digits/commas/rupee sign, format live in en-IN grouping
    const hasAlpha = /[a-zA-Z]/.test(raw);
    if (!hasAlpha && !raw.includes('.')) {
      const digitsOnly = raw.replace(/[^0-9]/g, '');
      if (!digitsOnly) {
        setRawText('');
        setShorthandHint(null);
        setParseError(null);
        onChange(null);
        return;
      }
      const num = Number(digitsOnly);
      if (!Number.isFinite(num) || num <= 0) {
        setRawText('');
        setShorthandHint(null);
        setParseError('Enter an amount of at least ₹1.');
        onChange(null);
        return;
      }
      const capped = Math.min(num, 10_000_000);
      setRawText(formatINREditable(String(capped)));
      setShorthandHint(null);
      setParseError(num > 10_000_000 ? "That's above ₹1,00,00,000, the most CLAR can check." : null);
      onChange(capped);
      return;
    }

    // Shorthand path (e.g. 6k, 1.5l, 1.5 lakh, 2cr)
    setRawText(raw);
    const parsed = parseIndianAmount(raw);
    if (parsed.ok && parsed.value !== null) {
      setParseError(null);
      setShorthandHint(parsed.usedShorthand ? `= ${formatINR(parsed.value)}` : null);
      onChange(parsed.value);
    } else {
      setShorthandHint(null);
      // Allow typing intermediate state like "1." or "1.5" before suffix
      if (/^[₹,\s]*\d+(?:\.\d*)?\s*$/.test(raw)) {
        setParseError(null);
      } else {
        setParseError(parsed.error ?? null);
      }
      onChange(null);
    }
  };

  const handleBlur = () => {
    if (rawText.trim()) {
      const parsed = parseIndianAmount(rawText);
      if (parsed.ok && parsed.value !== null) {
        setRawText(formatNumberIN(parsed.value));
        setShorthandHint(null);
        setParseError(null);
        onChange(parsed.value);
      } else if (parsed.error) {
        setParseError(parsed.error);
      }
    }
    onBlur?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '-' || e.key === '+') {
      e.preventDefault();
    }
  };

  const shownError = error || parseError;

  return (
    <div className={cn('space-y-2.5', className)}>
      {label && (
        <Label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </Label>
      )}
      <div className="amount-wrap relative rounded-[12px] transition-shadow duration-150">
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2 font-semibold select-none',
            size === 'lg' ? 'text-2xl' : 'text-base'
          )}
        >
          ₹
        </span>
        <input
          id={id}
          name={name}
          type="text"
          inputMode="decimal"
          enterKeyHint="go"
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          disabled={disabled}
          value={rawText}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={placeholder}
          aria-invalid={Boolean(shownError)}
          aria-describedby={shownError ? `${id}-error` : `${id}-hint`}
          className={cn(
            'w-full rounded-[12px] border bg-surface text-ink font-display tabular-nums placeholder:text-ink-3/60 transition-[border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/20 disabled:opacity-50',
            size === 'lg'
              ? 'h-16 pl-10 pr-4 text-[32px] sm:text-[40px] font-bold'
              : 'h-12 pl-8 pr-3.5 text-base font-semibold',
            shownError
              ? 'border-[var(--reflect)] focus-visible:ring-[var(--reflect)]/20'
              : 'border-line-strong/80 hover:border-line-strong focus-visible:border-brand'
          )}
        />
        {size === 'lg' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-0 h-[2px] rounded-full opacity-75"
            style={{ background: 'var(--grad)' }}
          />
        )}
      </div>

      <div className="min-h-[20px] flex items-center">
        {shownError ? (
          <p
            id={`${id}-error`}
            role="alert"
            className="text-xs sm:text-sm text-[var(--reflect)] font-medium"
          >
            {shownError}
          </p>
        ) : shorthandHint ? (
          <p id={`${id}-hint`} className="text-xs font-medium text-brand-text tabular-nums">
            {shorthandHint}
          </p>
        ) : (
          <p id={`${id}-hint`} className="text-xs text-ink-3">
            Try 500, 6k or 1.5l
          </p>
        )}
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
                onClick={() => {
                  setRawText(formatNumberIN(chip));
                  setShorthandHint(null);
                  setParseError(null);
                  onChange(chip);
                }}
                className={cn(
                  'min-h-[40px] px-3.5 py-1.5 rounded-full text-sm font-medium tabular-nums border transition-[border-color,background-color,color] duration-150',
                  active
                    ? 'border-brand bg-brand/12 text-brand-text font-semibold'
                    : 'bg-surface/80 border-line-strong/60 text-ink hover:border-brand/55'
                )}
              >
                {formatINR(chip)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
