'use client';

import * as React from 'react';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { CheckIcon } from 'lucide-react';

import { useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  const { fx } = useFxConfig();

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      data-fx={fx}
      className={cn(
        'peer size-5 shrink-0 rounded-[6px] border border-[var(--input-border)] bg-[var(--surface-panel)] shadow-[var(--shadow-sm)] transition-[border-color,background-color,transform,box-shadow] duration-150 outline-none data-[state=checked]:border-[var(--brand-btn)] data-[state=checked]:bg-[var(--brand-btn)] data-[state=checked]:text-[var(--btn-text)] focus-visible:flow-border focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 aria-invalid:border-[var(--verdict-reflect)] aria-invalid:ring-[3px] aria-invalid:ring-[var(--verdict-reflect)]/20 disabled:cursor-not-allowed disabled:opacity-50',
        fx !== 'off' && 'active:scale-95',
        fx === 'off' && 'transition-none',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className={cn(
          'flex items-center justify-center text-current',
          fx !== 'off' && 'data-[state=checked]:animate-in data-[state=checked]:zoom-in-75 duration-150'
        )}
      >
        <CheckIcon className="size-3.5" strokeWidth={2.4} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
