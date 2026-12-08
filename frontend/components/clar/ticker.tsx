'use client';

import { useEffect, useRef } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { EASE_EXPRESSIVE, useFxConfig } from '@/lib/motion';

export interface TickerProps {
  value: number;
  format: (n: number) => string;
  className?: string;
}

export function Ticker({ value, format, className }: TickerProps) {
  const reduce = useReducedMotion();
  const { isOff, isLite } = useFxConfig();
  const safeValue = Number.isFinite(value) ? value : 0;
  const immediate = Boolean(reduce || isOff);

  // Initialize identically on server and client to prevent React hydration mismatches.
  const mv = useMotionValue(safeValue);
  const text = useTransform(mv, (v) => format(v));
  const prevValueRef = useRef(safeValue);

  useEffect(() => {
    if (immediate) {
      mv.set(safeValue);
      prevValueRef.current = safeValue;
      return;
    }
    if (prevValueRef.current === safeValue) {
      mv.set(safeValue);
      return;
    }
    prevValueRef.current = safeValue;
    // Count-up duration capped strictly <= 700ms (Spec 7.5), ending on exact backend value.
    const durationSec = isLite ? 0.16 : 0.62;
    const ctrl = animate(mv, safeValue, {
      duration: durationSec,
      ease: EASE_EXPRESSIVE,
      onComplete: () => mv.set(safeValue),
    });
    return () => ctrl.stop();
  }, [safeValue, immediate, isLite, mv]);

  const finalFormatted = format(safeValue);

  return (
    <span className={className}>
      <motion.span aria-hidden="true" className="clar-num tabular-nums">
        {immediate ? finalFormatted : text}
      </motion.span>
      <span className="sr-only">{finalFormatted}</span>
    </span>
  );
}
