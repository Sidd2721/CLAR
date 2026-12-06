'use client'

import * as React from 'react'
import * as SwitchPrimitive from '@radix-ui/react-switch'

import { cn } from '@/lib/utils'

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'clar-switch group peer data-[state=checked]:bg-primary data-[state=unchecked]:bg-sunken focus-visible:border-[var(--focus-ring)] focus-visible:ring-[var(--focus-ring)]/40 inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-[var(--control-border)] data-[state=checked]:border-transparent px-0.5 shadow-xs transition-colors duration-200 outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={
          'clar-switch-thumb bg-white dark:data-[state=unchecked]:bg-ink dark:data-[state=checked]:bg-[var(--on-brand)] pointer-events-none block h-4.5 w-4.5 rounded-full shadow-xs ring-0 transition-[transform,width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0 group-active:w-5.5 data-[state=checked]:group-active:translate-x-4'
        }
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
