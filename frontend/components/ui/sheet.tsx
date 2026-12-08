'use client';

import * as React from 'react';
import * as SheetPrimitive from '@radix-ui/react-dialog';
import { motion } from 'motion/react';
import { XIcon } from 'lucide-react';

import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

const SheetOriginContext = React.createContext<{
  triggerOriginRef: React.MutableRefObject<string | null>;
}>({
  triggerOriginRef: { current: null },
});

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  const triggerOriginRef = React.useRef<string | null>(null);
  return (
    <SheetOriginContext.Provider value={{ triggerOriginRef }}>
      <SheetPrimitive.Root data-slot="sheet" {...props} />
    </SheetOriginContext.Provider>
  );
}

function SheetTrigger({
  onPointerDown,
  onClick,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  const { triggerOriginRef } = React.useContext(SheetOriginContext);
  const capture = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    triggerOriginRef.current = `${Math.round(r.left + r.width / 2)}px ${Math.round(r.top + r.height / 2)}px`;
  };
  return (
    <SheetPrimitive.Trigger
      data-slot="sheet-trigger"
      onPointerDown={(e) => {
        capture(e.currentTarget);
        onPointerDown?.(e);
      }}
      onClick={(e) => {
        capture(e.currentTarget);
        onClick?.(e);
      }}
      {...props}
    />
  );
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  const { fx } = useFxConfig();

  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      data-fx={fx}
      className={cn(
        'fixed inset-0 z-50 bg-black/55',
        fx === 'full' && 'backdrop-blur-[3px]',
        fx !== 'off' &&
          'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 duration-200',
        className
      )}
      {...props}
    />
  );
}

function SheetContent({
  className,
  children,
  side = 'right',
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: 'top' | 'right' | 'bottom' | 'left';
}) {
  const { fx } = useFxConfig();
  const { triggerOriginRef } = React.useContext(SheetOriginContext);

  const springTransition = getMotionTransition('liquid', fx);
  const initialMotion =
    fx === 'off'
      ? false
      : fx === 'lite'
        ? { opacity: 0 }
        : side === 'right'
          ? { opacity: 0, x: 28 }
          : side === 'left'
            ? { opacity: 0, x: -28 }
            : side === 'top'
              ? { opacity: 0, y: -24 }
              : { opacity: 0, y: 24 };

  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-fx={fx}
        style={{
          transformOrigin: triggerOriginRef.current ?? undefined,
        }}
        className={cn(
          'fixed z-50 flex flex-col gap-4 bg-[var(--panel)] text-[var(--ink)] border-[var(--hairline)] shadow-[var(--shadow-lg)] clar-scroll-contain outline-none',
          fx !== 'off' &&
            'data-[state=open]:animate-in data-[state=closed]:animate-out transition ease-[var(--ease-expressive)] data-[state=closed]:duration-200 data-[state=open]:duration-300',
          side === 'right' &&
            'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm rounded-l-[20px]',
          side === 'left' &&
            'data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm rounded-r-[20px]',
          side === 'top' &&
            'data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 h-auto border-b rounded-b-[20px]',
          side === 'bottom' &&
            'data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 h-auto border-t rounded-t-[20px]',
          className
        )}
        {...props}
      >
        <motion.div
          initial={initialMotion}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={springTransition}
          className="flex flex-1 flex-col gap-4 min-h-0"
        >
          {children}
        </motion.div>
        <SheetPrimitive.Close className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-[8px] text-[var(--ink-2)] transition-colors hover:bg-[var(--sunken)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:pointer-events-none">
          <XIcon className="size-4" />
          <span className="sr-only">Close</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-header"
      className={cn('flex flex-col gap-1.5 p-4', className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn('mt-auto flex flex-col gap-2 p-4', className)}
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn('font-display font-semibold text-[var(--ink)]', className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn('text-sm text-[var(--ink-2)]', className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
