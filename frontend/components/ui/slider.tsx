'use client';

import * as React from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { motion } from 'motion/react';

import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface SliderProps extends React.ComponentProps<typeof SliderPrimitive.Root> {
  /** WCAG 2.5.7 dragging alternative: renders a synchronized numeric input beside the track. */
  showNumericInput?: boolean;
  /** Accessible label for the numeric companion input. */
  numericInputLabel?: string;
}

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  step = 1,
  orientation = 'horizontal',
  disabled = false,
  showNumericInput = false,
  numericInputLabel,
  onValueChange,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  ...props
}: SliderProps) {
  const { fx } = useFxConfig();
  const [stretch, setStretch] = React.useState<{ sx: number; sy: number }>({ sx: 1, sy: 1 });
  const draggingRef = React.useRef(false);
  const lastPointerRef = React.useRef<{ x: number; y: number; t: number } | null>(null);
  const settleTimerRef = React.useRef<number | null>(null);

  const [internalValues, setInternalValues] = React.useState<number[]>(() =>
    Array.isArray(value)
      ? value
      : Array.isArray(defaultValue)
        ? defaultValue
        : [min]
  );

  React.useEffect(() => {
    if (Array.isArray(value)) {
      setInternalValues(value);
    }
  }, [value]);

  React.useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const _values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? internalValues
          : internalValues,
    [value, defaultValue, internalValues]
  );

  const scheduleSettle = React.useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      setStretch({ sx: 1, sy: 1 });
    }, 90);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    onPointerDown?.(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current && fx === 'full' && !disabled) {
      const now = performance.now();
      const prev = lastPointerRef.current;
      if (prev) {
        const dt = Math.max(8, now - prev.t);
        const delta = orientation === 'vertical' ? e.clientY - prev.y : e.clientX - prev.x;
        const velocity = Math.abs(delta) / dt; // px per ms
        const amount = Math.min(0.34, velocity * 0.28);
        if (amount > 0.03) {
          setStretch(
            orientation === 'vertical'
              ? { sx: 1 - amount * 0.35, sy: 1 + amount }
              : { sx: 1 + amount, sy: 1 - amount * 0.35 }
          );
          scheduleSettle();
        }
      }
      lastPointerRef.current = { x: e.clientX, y: e.clientY, t: now };
    }
    onPointerMove?.(e);
  };

  const endDrag = () => {
    draggingRef.current = false;
    lastPointerRef.current = null;
    setStretch({ sx: 1, sy: 1 });
  };

  const handleValueChange = (next: number[]) => {
    if (!Array.isArray(value)) {
      setInternalValues(next);
    }
    onValueChange?.(next);
  };

  const handleNumericChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Number(e.target.value);
    if (!Number.isFinite(raw)) return;
    const clamped = Math.max(min, Math.min(max, raw));
    const next = [_values[0] !== undefined ? clamped : min, ..._values.slice(1)];
    handleValueChange(next);
  };

  const thumbTransition = getMotionTransition('liquid', fx);
  const currentPrimary = _values[0] ?? min;

  return (
    <div className={cn('flex items-center gap-3 w-full', orientation === 'vertical' && 'h-full w-auto flex-col')}>
      <SliderPrimitive.Root
        data-slot="slider"
        data-fx={fx}
        defaultValue={defaultValue}
        value={value}
        min={min}
        max={max}
        step={step}
        orientation={orientation}
        disabled={disabled}
        onValueChange={handleValueChange}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => {
          endDrag();
          onPointerUp?.(e);
        }}
        onPointerCancel={(e) => {
          endDrag();
          onPointerCancel?.(e);
        }}
        className={cn(
          'relative flex w-full touch-none items-center select-none data-[disabled]:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col',
          className
        )}
        {...props}
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="bg-[var(--sunken)] border border-[var(--input-border)]/70 relative grow overflow-hidden rounded-full data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2.5"
        >
          <SliderPrimitive.Range
            data-slot="slider-range"
            className="clar-slider-range absolute data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
            style={{ background: 'var(--grad)' }}
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            key={index}
            className="group/thumb relative flex size-6 shrink-0 items-center justify-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50"
          >
            <motion.span
              aria-hidden="true"
              animate={
                fx === 'full'
                  ? { scaleX: stretch.sx, scaleY: stretch.sy }
                  : { scaleX: 1, scaleY: 1 }
              }
              transition={thumbTransition}
              className={cn(
                'block size-5 rounded-full border-2 border-[var(--brand-btn)] bg-[var(--panel)] shadow-[var(--shadow-sm)] transition-transform duration-150',
                fx !== 'off' &&
                  'group-hover/thumb:scale-110 group-active/thumb:scale-95 group-hover/thumb:shadow-[var(--glow-brand)]'
              )}
            />
          </SliderPrimitive.Thumb>
        ))}
      </SliderPrimitive.Root>

      {showNumericInput && (
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={currentPrimary}
          onChange={handleNumericChange}
          aria-label={numericInputLabel || (ariaLabel ? `${ariaLabel} numeric value` : 'Slider numeric value')}
          className="clar-num h-9 w-24 shrink-0 rounded-[8px] border border-[var(--input-border)] bg-[var(--surface-panel)] px-2.5 text-right text-sm text-[var(--ink)] tabular-nums focus-visible:flow-border focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:opacity-50"
        />
      )}
    </div>
  );
}

export { Slider };
