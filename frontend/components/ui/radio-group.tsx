'use client';

import * as React from 'react';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';

import { useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn('grid gap-3', className)}
      {...props}
    />
  );
}

function RadioGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  const { fx } = useFxConfig();

  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      data-fx={fx}
      className={cn(
        'aspect-square size-5 shrink-0 rounded-full border border-[var(--input-border)] bg-[var(--surface-panel)] text-[var(--brand-btn)] shadow-[var(--shadow-sm)] transition-[border-color,box-shadow,transform] duration-150 outline-none data-[state=checked]:border-[var(--brand-btn)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 aria-invalid:border-[var(--verdict-reflect)] disabled:cursor-not-allowed disabled:opacity-50',
        fx !== 'off' && 'active:scale-95',
        fx === 'off' && 'transition-none',
        className
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="relative flex items-center justify-center"
      >
        <span
          aria-hidden="true"
          className={cn(
            'size-2.5 rounded-full bg-[var(--brand-btn)]',
            fx !== 'off' && 'animate-in zoom-in-50 duration-150'
          )}
        />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}

export { RadioGroup, RadioGroupItem };
