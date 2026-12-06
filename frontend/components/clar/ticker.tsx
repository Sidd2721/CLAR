'use client';

import { useEffect, useRef } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { ease } from '@/lib/motion';

export function Ticker({
  value,
  format,
  className,
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  // Initialize identically on server and client to prevent React #418 hydration mismatches.
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => format(Math.round(v)));
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (reduce) {
      mv.set(value);
      prevValueRef.current = value;
      return;
    }
    if (prevValueRef.current === value) {
      mv.set(value);
      return;
    }
    prevValueRef.current = value;
    const ctrl = animate(mv, value, { duration: 0.55, ease });
    return () => ctrl.stop();
  }, [value, reduce, mv]);

  return (
    <span className={className}>
      <motion.span aria-hidden="true" className="num">
        {text}
      </motion.span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
