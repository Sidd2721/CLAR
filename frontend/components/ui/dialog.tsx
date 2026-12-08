'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion } from 'motion/react';
import { XIcon } from 'lucide-react';

import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface TriggerRect {
  x: number;
  y: number;
}

const DialogOriginContext = React.createContext<{
  triggerRectRef: React.MutableRefObject<TriggerRect | null>;
}>({
  triggerRectRef: { current: null },
});

function captureTriggerCenter(el: HTMLElement | null): TriggerRect | null {
  if (!el || typeof window === 'undefined') return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return {
    x: r.left + r.width / 2,
    y: r.top + r.height / 2,
  };
}

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  const triggerRectRef = React.useRef<TriggerRect | null>(null);
  return (
    <DialogOriginContext.Provider value={{ triggerRectRef }}>
      <DialogPrimitive.Root data-slot="dialog" {...props} />
    </DialogOriginContext.Provider>
  );
}

function DialogTrigger({
  onPointerDown,
  onClick,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  const { triggerRectRef } = React.useContext(DialogOriginContext);
  return (
    <DialogPrimitive.Trigger
      data-slot="dialog-trigger"
      onPointerDown={(e) => {
        triggerRectRef.current = captureTriggerCenter(e.currentTarget);
        onPointerDown?.(e);
      }}
      onClick={(e) => {
        triggerRectRef.current = captureTriggerCenter(e.currentTarget);
        onClick?.(e);
      }}
      {...props}
    />
  );
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  const { fx } = useFxConfig();

  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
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

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
}) {
  const { fx } = useFxConfig();
  const { triggerRectRef } = React.useContext(DialogOriginContext);

  const initialOffset = React.useMemo(() => {
    if (typeof window === 'undefined' || fx === 'off') {
      return { dx: 0, dy: 0 };
    }
    const source =
      triggerRectRef.current ??
      captureTriggerCenter(document.activeElement as HTMLElement | null);
    if (!source) return { dx: 0, dy: 12 };
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v));
    return {
      dx: clamp((source.x - cx) * 0.28, 120),
      dy: clamp((source.y - cy) * 0.28, 100),
    };
  }, [fx, triggerRectRef]);

  const springTransition = getMotionTransition('liquid', fx);

  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-fx={fx}
        className="fixed top-[50%] left-[50%] z-50 w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] sm:max-w-lg outline-none"
        {...props}
      >
        <motion.div
          initial={
            fx === 'off'
              ? false
              : fx === 'lite'
                ? { opacity: 0, scale: 0.97 }
                : { opacity: 0, scale: 0.9, x: initialOffset.dx, y: initialOffset.dy }
          }
          animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
          transition={springTransition}
          className={cn(
            'raised relative grid w-full gap-4 rounded-[20px] border border-[var(--hairline)] p-6 text-[var(--ink)] shadow-[var(--shadow-lg)] clar-scroll-contain',
            className
          )}
        >
          {children}
          {showCloseButton && (
            <DialogPrimitive.Close
              data-slot="dialog-close"
              className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-[8px] text-[var(--ink-2)] transition-colors hover:bg-[var(--sunken)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
            >
              <XIcon />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          )}
        </motion.div>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
        className
      )}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('font-display text-lg leading-none font-semibold text-[var(--ink)]', className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-sm text-[var(--ink-2)]', className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
