'use client';

import * as React from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { motion } from 'motion/react';

import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

function Popover({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverContent({
  className,
  align = 'center',
  sideOffset = 6,
  children,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  const { fx } = useFxConfig();
  const springTransition = getMotionTransition('liquid', fx);

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        data-fx={fx}
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'z-50 w-72 max-h-[var(--radix-popover-content-available-height)] origin-(--radix-popover-content-transform-origin) outline-hidden',
          fx !== 'off' &&
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
          className
        )}
        {...props}
      >
        <motion.div
          initial={fx === 'off' ? false : { opacity: 0, scale: fx === 'lite' ? 0.97 : 0.93 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={springTransition}
          style={{ transformOrigin: 'var(--radix-popover-content-transform-origin)' }}
          className="max-h-[var(--radix-popover-content-available-height)] overflow-y-auto rounded-[16px] border border-[var(--hairline)] bg-[color-mix(in_oklab,var(--panel)_97%,transparent)] p-3.5 text-[var(--ink)] shadow-[var(--shadow-lg)] backdrop-blur-xl forced-colors:border-2 forced-colors:border-[ButtonText] forced-colors:bg-[Canvas]"
        >
          {children}
        </motion.div>
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  );
}

function PopoverAnchor({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
