'use client';

import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { motion } from 'motion/react';

import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

function Switch({
  className,
  checked,
  defaultChecked,
  onCheckedChange,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  const { fx } = useFxConfig();
  const [internalChecked, setInternalChecked] = React.useState(Boolean(defaultChecked));
  const [squashing, setSquashing] = React.useState(false);
  const timerRef = React.useRef<number | null>(null);

  const isChecked = checked !== undefined ? checked : internalChecked;

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCheckedChange = (next: boolean) => {
    if (checked === undefined) {
      setInternalChecked(next);
    }
    if (fx === 'full') {
      setSquashing(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setSquashing(false), 180);
    }
    onCheckedChange?.(next);
  };

  const thumbTransition = getMotionTransition('liquid', fx);

  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-fx={fx}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={handleCheckedChange}
      className={cn(
        'clar-switch group peer relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-[var(--input-border)] bg-[var(--sunken)] px-0.5 shadow-[var(--shadow-sm)] transition-colors duration-200 outline-none data-[state=checked]:border-transparent data-[state=checked]:bg-[var(--brand-btn)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        fx === 'off' && 'transition-none',
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb asChild data-slot="switch-thumb">
        <motion.span
          initial={false}
          animate={{
            x: isChecked ? 20 : 0,
            scaleX: fx === 'full' && squashing ? 1.24 : 1,
            scaleY: fx === 'full' && squashing ? 0.84 : 1,
          }}
          transition={thumbTransition}
          className={cn(
            'clar-switch-thumb pointer-events-none block h-4.5 w-4.5 rounded-full shadow-xs ring-0',
            isChecked
              ? 'bg-[var(--btn-text)]'
              : 'bg-[var(--panel)] border border-[var(--input-border)]/40 dark:bg-[var(--ink)]'
          )}
        />
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  );
}

export { Switch };
