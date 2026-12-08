'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Check } from 'lucide-react';

import { useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "group/btn relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-[12px] text-sm font-medium select-none [transform:translate3d(var(--mag-x,0px),var(--mag-y,0px),0)_scale(1)] transition-[transform,opacity,background-color,border-color,box-shadow] duration-150 ease-[var(--ease-standard)] active:not-disabled:[transform:translate3d(var(--mag-x,0px),var(--mag-y,0px),0)_scale(0.97)_scaleX(1.02)_scaleY(0.96)] disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 aria-invalid:ring-[var(--verdict-reflect)]/25 aria-invalid:border-[var(--verdict-reflect)] data-[fx=off]:transition-none data-[fx=off]:active:[transform:none]",
  {
    variants: {
      variant: {
        default:
          'text-[var(--btn-text)] bg-[linear-gradient(135deg,var(--brand-btn)_0%,color-mix(in_oklab,var(--brand-btn)_84%,var(--brand-b))_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-2px_0_rgba(0,0,0,0.14),0_4px_14px_-4px_var(--glow-a)] hover:not-disabled:shadow-[inset_0_1px_0_rgba(255,255,255,0.32),inset_0_-2px_0_rgba(0,0,0,0.14),var(--glow-brand)]',
        destructive:
          'bg-[var(--destructive)] text-[var(--destructive-foreground)] border border-[var(--verdict-reflect-line)]/50 shadow-[var(--shadow-sm)] hover:not-disabled:brightness-95 dark:hover:not-disabled:brightness-110 focus-visible:outline-[var(--verdict-reflect)]',
        outline:
          'flow-border text-[var(--ink)] shadow-[var(--shadow-sm)] hover:not-disabled:shadow-[var(--shadow-md)]',
        secondary:
          'flow-border text-[var(--ink)] shadow-[var(--shadow-sm)] hover:not-disabled:shadow-[var(--shadow-md)]',
        ghost:
          'border border-transparent text-[var(--ink)] hover:not-disabled:flow-border focus-visible:flow-border hover:not-disabled:bg-[var(--sunken)]/70',
        link: 'text-[var(--brand-text)] underline-offset-4 hover:underline active:![transform:none]',
      },
      size: {
        default: 'h-11 px-4 py-2 has-[>svg]:px-3.5',
        sm: 'h-9 rounded-[12px] gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-[52px] rounded-[12px] px-6 text-base has-[>svg]:px-5',
        icon: 'size-11 rounded-full active:not-disabled:[transform:translate3d(var(--mag-x,0px),var(--mag-y,0px),0)_scale(0.92)]',
        'icon-sm':
          'size-9 rounded-full active:not-disabled:[transform:translate3d(var(--mag-x,0px),var(--mag-y,0px),0)_scale(0.92)]',
        'icon-lg':
          'size-[52px] rounded-full active:not-disabled:[transform:translate3d(var(--mag-x,0px),var(--mag-y,0px),0)_scale(0.92)]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ComponentProps<'button'>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Shows a fixed-width pulsing droplet without shifting layout. */
  loading?: boolean;
  /** Accessible status text announced while loading. */
  loadingLabel?: string;
  /** Shows a calm neutral check confirmation without shifting layout. */
  success?: boolean;
  /** Accessible status text announced on success. */
  successLabel?: string;
  /** Accessible reason attached via aria-describedby when disabled. */
  disabledReason?: string;
  /** Enables <= 6px pointer magnet in Full effects tier (default true for interactive buttons). */
  magnet?: boolean;
}

interface RippleState {
  id: number;
  x: number;
  y: number;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  loading = false,
  loadingLabel = 'Working',
  success = false,
  successLabel = 'Done',
  disabledReason,
  magnet = true,
  disabled,
  children,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  'aria-describedby': ariaDescribedBy,
  ...props
}: ButtonProps) {
  const { fx } = useFxConfig();
  const rectRef = React.useRef<DOMRect | null>(null);
  const rippleTimerRef = React.useRef<number | null>(null);
  const [ripple, setRipple] = React.useState<RippleState | null>(null);
  const reasonId = React.useId();

  const isDisabled = Boolean(disabled || loading);
  const isPrimary = !variant || variant === 'default';
  const allowMagnet = magnet && fx === 'full' && !isDisabled && variant !== 'link';

  React.useEffect(() => {
    return () => {
      if (rippleTimerRef.current !== null) {
        window.clearTimeout(rippleTimerRef.current);
      }
    };
  }, []);

  const updatePointerMetrics = (
    el: HTMLElement,
    e: React.PointerEvent<HTMLButtonElement>,
    refreshRect: boolean
  ) => {
    if (refreshRect || !rectRef.current) {
      rectRef.current = el.getBoundingClientRect();
    }
    const rect = rectRef.current;
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const pctX = clamp(Math.round((relX / rect.width) * 100), 0, 100);
    const pctY = clamp(Math.round((relY / rect.height) * 100), 0, 100);

    el.style.setProperty('--lx', `${pctX}%`);
    el.style.setProperty('--ly', `${pctY}%`);
    el.style.setProperty('--mx', `${Math.round(relX)}px`);
    el.style.setProperty('--my', `${Math.round(relY)}px`);

    if (allowMagnet && e.pointerType === 'mouse') {
      const dx = clamp(((relX - rect.width / 2) / (rect.width / 2)) * 5, -6, 6);
      const dy = clamp(((relY - rect.height / 2) / (rect.height / 2)) * 4, -6, 6);
      el.style.setProperty('--mag-x', `${dx.toFixed(2)}px`);
      el.style.setProperty('--mag-y', `${dy.toFixed(2)}px`);
    }
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDisabled && fx !== 'off') {
      updatePointerMetrics(e.currentTarget, e, true);
    }
    onPointerEnter?.(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDisabled && fx !== 'off') {
      updatePointerMetrics(e.currentTarget, e, false);
    }
    onPointerMove?.(e);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    rectRef.current = null;
    e.currentTarget.style.setProperty('--mag-x', '0px');
    e.currentTarget.style.setProperty('--mag-y', '0px');
    onPointerLeave?.(e);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDisabled && !asChild && fx !== 'off') {
      const rect = rectRef.current ?? e.currentTarget.getBoundingClientRect();
      const x = Math.round(e.clientX - rect.left);
      const y = Math.round(e.clientY - rect.top);
      const id = Date.now();
      setRipple({ id, x, y });
      if (rippleTimerRef.current !== null) {
        window.clearTimeout(rippleTimerRef.current);
      }
      rippleTimerRef.current = window.setTimeout(() => {
        setRipple((curr) => (curr?.id === id ? null : curr));
      }, 420);
    }
    onPointerDown?.(e);
  };

  const describedBy =
    isDisabled && disabledReason
      ? [ariaDescribedBy, reasonId].filter(Boolean).join(' ')
      : ariaDescribedBy;

  if (asChild) {
    return (
      <Slot
        data-slot="button"
        data-fx={fx}
        aria-busy={loading || undefined}
        aria-disabled={isDisabled || undefined}
        aria-describedby={describedBy}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </Slot>
    );
  }

  return (
    <>
      <button
        data-slot="button"
        data-fx={fx}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-describedby={describedBy}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {/* Primary radial liquid hover + sheen layer (Full/Lite only) */}
        {isPrimary && !isDisabled && fx !== 'off' && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-200 group-hover/btn:opacity-100"
              style={{
                background:
                  'radial-gradient(120px circle at var(--mx, 50%) var(--my, 50%), color-mix(in oklab, var(--brand-b) 34%, transparent), transparent 72%)',
              }}
            />
            {fx === 'full' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 -translate-x-[130%] skew-x-[-20deg] bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.28),transparent)] transition-transform duration-500 ease-[var(--ease-expressive)] group-hover/btn:translate-x-[130%]"
              />
            )}
          </>
        )}

        {/* Press ripple ring */}
        {ripple && fx !== 'off' && (
          <span
            key={ripple.id}
            aria-hidden="true"
            className="pointer-events-none absolute z-0 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-current/45 animate-ping"
            style={{ left: ripple.x, top: ripple.y, animationDuration: '400ms', animationIterationCount: 1 }}
          />
        )}

        {/* Fixed-width label container so loading/success never shifts button width */}
        <span className="relative z-10 inline-grid place-items-center">
          <span
            className={cn(
              'col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-opacity duration-150',
              (loading || success) && 'opacity-0 pointer-events-none'
            )}
            aria-hidden={loading || success || undefined}
          >
            {children}
          </span>

          {loading && (
            <span className="col-start-1 row-start-1 inline-flex items-center justify-center">
              <span
                aria-hidden="true"
                className={cn(
                  'inline-block size-3.5 rounded-full bg-current/90 shadow-[0_0_8px_currentColor]',
                  fx !== 'off' && 'animate-pulse'
                )}
              />
              <span className="sr-only">{loadingLabel}</span>
            </span>
          )}

          {!loading && success && (
            <span className="col-start-1 row-start-1 inline-flex items-center justify-center">
              <Check className="size-4" strokeWidth={2.25} aria-hidden="true" />
              <span className="sr-only">{successLabel}</span>
            </span>
          )}
        </span>
      </button>
      {isDisabled && disabledReason && (
        <span id={reasonId} className="sr-only">
          {disabledReason}
        </span>
      )}
    </>
  );
}

export { Button, buttonVariants };
