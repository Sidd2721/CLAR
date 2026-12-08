'use client';

import * as React from 'react';

import { useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

function Input({
  className,
  type,
  onFocus,
  onBlur,
  'aria-invalid': ariaInvalid,
  ...props
}: React.ComponentProps<'input'>) {
  const { fx } = useFxConfig();
  const [focused, setFocused] = React.useState(false);
  const invalid = ariaInvalid === true || ariaInvalid === 'true';

  return (
    <input
      type={type}
      data-slot="input"
      data-fx={fx}
      aria-invalid={ariaInvalid}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      className={cn(
        'file:text-[var(--ink)] placeholder:text-[var(--ink-3)] selection:bg-[var(--brand-btn)]/25 selection:text-[var(--ink)] h-12 w-full min-w-0 rounded-[12px] border border-[var(--input-border)] bg-[var(--surface-panel)] px-3.5 py-2 text-base text-[var(--ink)] shadow-[var(--shadow-sm)] transition-[border-color,box-shadow,background-color] duration-150 outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        focused && !invalid && 'flow-border',
        'focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2',
        'aria-invalid:border-[var(--verdict-reflect)] aria-invalid:ring-[3px] aria-invalid:ring-[var(--verdict-reflect)]/20',
        fx === 'off' && 'transition-none',
        className
      )}
      {...props}
    />
  );
}

export { Input };
