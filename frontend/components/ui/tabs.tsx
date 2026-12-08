'use client';

import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { motion } from 'motion/react';

import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface TabsHoverContextValue {
  onTriggerHover: (el: HTMLElement | null) => void;
}

const TabsHoverContext = React.createContext<TabsHoverContextValue>({
  onTriggerHover: () => {},
});

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn('flex flex-col gap-2', className)}
      {...props}
    />
  );
}

function TabsList({
  className,
  children,
  onMouseLeave,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const { fx } = useFxConfig();
  const [indicator, setIndicator] = React.useState<RectBox | null>(null);
  const [hoverRect, setHoverRect] = React.useState<RectBox | null>(null);

  const measureActive = React.useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLElement>('[data-state="active"]');
    if (!active || active.offsetWidth <= 0) {
      setIndicator(null);
      return;
    }
    setIndicator({
      left: active.offsetLeft,
      top: active.offsetTop,
      width: active.offsetWidth,
      height: active.offsetHeight,
    });
  }, []);

  React.useLayoutEffect(() => {
    measureActive();
    const list = listRef.current;
    if (!list) return;

    const observer = new MutationObserver(measureActive);
    observer.observe(list, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-state'],
    });

    const resizeObserver = new ResizeObserver(measureActive);
    resizeObserver.observe(list);

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
    };
  }, [measureActive]);

  const onTriggerHover = React.useCallback(
    (el: HTMLElement | null) => {
      if (!el || fx === 'off' || el.dataset.state === 'active') {
        setHoverRect(null);
        return;
      }
      setHoverRect({
        left: el.offsetLeft,
        top: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      });
    },
    [fx]
  );

  const activeTransition = getMotionTransition('liquid', fx);
  const hoverTransition = getMotionTransition('snappy', fx);

  return (
    <TabsHoverContext.Provider value={{ onTriggerHover }}>
      <TabsPrimitive.List
        ref={listRef}
        data-slot="tabs-list"
        onMouseLeave={(e) => {
          setHoverRect(null);
          onMouseLeave?.(e);
        }}
        className={cn(
          'relative inline-flex h-10 w-fit items-center justify-center rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)] p-[3px] text-[var(--ink-2)]',
          className
        )}
        {...props}
      >
        {hoverRect && fx !== 'off' && (
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              x: hoverRect.left,
              y: hoverRect.top,
              width: hoverRect.width,
              height: hoverRect.height,
            }}
            transition={hoverTransition}
            className="pointer-events-none absolute top-0 left-0 rounded-[9px] bg-[var(--panel)]/65 border border-[var(--hairline)]/80"
          />
        )}
        {indicator && (
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              x: indicator.left,
              y: indicator.top,
              width: indicator.width,
              height: indicator.height,
            }}
            transition={activeTransition}
            className="pointer-events-none absolute top-0 left-0 rounded-[9px] bg-[var(--panel)] border border-[var(--hairline)] shadow-[var(--shadow-sm)]"
          />
        )}
        {children}
      </TabsPrimitive.List>
    </TabsHoverContext.Provider>
  );
}

function TabsTrigger({
  className,
  onMouseEnter,
  onFocus,
  onBlur,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const { onTriggerHover } = React.useContext(TabsHoverContext);

  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      onMouseEnter={(e) => {
        onTriggerHover(e.currentTarget);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        onTriggerHover(e.currentTarget);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        onTriggerHover(null);
        onBlur?.(e);
      }}
      className={cn(
        "relative z-10 inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-[9px] border border-transparent px-3 py-1 text-sm font-medium whitespace-nowrap text-[var(--ink-2)] transition-colors duration-150 hover:text-[var(--ink)] data-[state=active]:text-[var(--ink)] data-[state=active]:font-semibold focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('flex-1 outline-none', className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
