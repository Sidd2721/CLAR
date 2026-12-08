'use client';

import React, { useEffect, useId, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { Label } from '@/components/ui/label';
import { formatINR, formatINREditable, formatNumberIN } from '@/lib/format';
import { parseIndianAmount } from '@/lib/amount-parser';
import { getMotionTransition, useFxConfig } from '@/lib/motion';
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
  const { fx } = useFxConfig();
  const chipGroupId = useId();
  const [focused, setFocused] = useState(false);
  const [rawText, setRawText] = useState<string>(() =>
    typeof value === 'number' && Number.isFinite(value) && value > 0
      ? formatNumberIN(value)
      : ''
  );
  const [echoAmount, setEchoAmount] = useState<string | null>(() =>
    typeof value === 'number' && Number.isFinite(value) && value > 0
      ? formatINR(value)
      : null
  );
  const [usedShorthand, setUsedShorthand] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    const parsedCurrent = rawText
      ? parseIndianAmount(rawText)
      : { ok: false, value: null, usedShorthand: false };
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      setEchoAmount(formatINR(value));
      if (!parsedCurrent.ok || parsedCurrent.value !== value) {
        setRawText(formatNumberIN(value));
        setUsedShorthand(false);
        setParseError(null);
      }
    } else {
      setEchoAmount(null);
      if (!rawText) {
        setUsedShorthand(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!raw.trim()) {
      setRawText('');
      setEchoAmount(null);
      setUsedShorthand(false);
      setParseError(null);
      onChange(null);
      return;
    }

    const hasAlpha = /[a-zA-Z]/.test(raw);
    if (!hasAlpha && !raw.includes('.')) {
      const digitsOnly = raw.replace(/[^0-9]/g, '');
      if (!digitsOnly) {
        setRawText('');
        setEchoAmount(null);
        setUsedShorthand(false);
        setParseError(null);
        onChange(null);
        return;
      }
      const num = Number(digitsOnly);
      if (!Number.isFinite(num) || num <= 0) {
        setRawText('');
        setEchoAmount(null);
        setUsedShorthand(false);
        setParseError('Enter an amount of at least ₹1.');
        onChange(null);
        return;
      }
      const capped = Math.min(num, 10_000_000);
      setRawText(formatINREditable(String(capped)));
      setEchoAmount(formatINR(capped));
      setUsedShorthand(false);
      setParseError(
        num > 10_000_000 ? "That's above ₹1,00,00,000, the most CLAR can check." : null
      );
      onChange(capped);
      return;
    }

    // Shorthand path (e.g. 6k, 1.5L, 1.5 lakh, 2cr)
    setRawText(raw);
    const parsed = parseIndianAmount(raw);
    if (parsed.ok && parsed.value !== null) {
      setParseError(null);
      setUsedShorthand(parsed.usedShorthand);
      setEchoAmount(formatINR(parsed.value));
      onChange(parsed.value);
    } else {
      setEchoAmount(null);
      setUsedShorthand(false);
      if (/^[₹,\s]*\d+(?:\.\d*)?\s*$/.test(raw)) {
        setParseError(null);
      } else {
        setParseError(parsed.error ?? null);
      }
      onChange(null);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    if (rawText.trim()) {
      const parsed = parseIndianAmount(rawText);
      if (parsed.ok && parsed.value !== null) {
        setRawText(formatNumberIN(parsed.value));
        setEchoAmount(formatINR(parsed.value));
        setUsedShorthand(false);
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
  const chipTransition = getMotionTransition('liquid', fx);

  return (
    <div className={cn('space-y-2.5', className)}>
      {label && (
        <Label htmlFor={id} className="text-sm font-medium text-[var(--ink)]">
          {label}
        </Label>
      )}
      <div
        className={cn(
          'amount-wrap relative rounded-[12px] transition-shadow duration-150',
          focused && !shownError && 'flow-border'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-[var(--ink-2)] select-none',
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
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          placeholder={placeholder}
          aria-invalid={Boolean(shownError)}
          aria-describedby={shownError ? `${id}-error` : `${id}-hint`}
          className={cn(
            'clar-num w-full rounded-[12px] border text-[var(--ink)] font-display tabular-nums placeholder:text-[var(--ink-3)]/65 transition-[border-color,box-shadow,background-color] duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:opacity-50',
            focused && !shownError
              ? 'border-transparent bg-transparent'
              : 'bg-[var(--surface-panel)]',
            size === 'lg'
              ? 'h-16 pl-10 pr-4 text-[32px] sm:text-[40px] font-bold'
              : 'h-12 pl-8 pr-3.5 text-base font-semibold',
            shownError
              ? 'border-[var(--verdict-reflect)] ring-[3px] ring-[var(--verdict-reflect)]/20'
              : !focused && 'border-[var(--input-border)] hover:border-[var(--brand-text)]'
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

      <div className="min-h-[22px] flex items-center justify-between gap-2">
        {shownError ? (
          <p
            id={`${id}-error`}
            role="alert"
            className="text-xs sm:text-sm font-medium text-[var(--verdict-reflect)]"
          >
            {shownError}
          </p>
        ) : echoAmount ? (
          <p
            id={`${id}-hint`}
            data-slot="amount-echo"
            aria-live="polite"
            className="clar-num text-xs font-medium text-[var(--brand-text)] tabular-nums"
          >
            {usedShorthand ? `= ${echoAmount}` : echoAmount}
          </p>
        ) : (
          <p id={`${id}-hint`} className="text-xs text-[var(--ink-3)]">
            Try 500, 6k, 1.5L, or 2cr
          </p>
        )}
      </div>

      {quickChips && quickChips.length > 0 && (
        <LayoutGroup id={chipGroupId}>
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
                    setEchoAmount(formatINR(chip));
                    setUsedShorthand(false);
                    setParseError(null);
                    onChange(chip);
                  }}
                  className={cn(
                    'clar-num relative min-h-[40px] overflow-hidden rounded-full border px-3.5 py-1.5 text-sm font-medium tabular-nums transition-[border-color,color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:opacity-50',
                    fx !== 'off' && 'active:scale-[0.97]',
                    active
                      ? 'border-[var(--brand-btn)] text-[var(--brand-text)] font-semibold'
                      : 'border-[var(--input-border)] bg-[var(--surface-panel)] text-[var(--ink)] hover:border-[var(--brand-text)] hover:bg-[var(--brand-50)]/60'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={fx === 'off' ? undefined : `${chipGroupId}-chip-active`}
                      transition={chipTransition}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[var(--brand-50)]"
                    />
                  )}
                  <span className="relative z-10">{formatINR(chip)}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      )}
    </div>
  );
}
