'use client';

import { useId } from 'react';
import { motion } from 'motion/react';
import { useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface LoaderProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  text?: string;
}

const SIZE_PX = {
  sm: 18,
  md: 26,
  lg: 36,
} as const;

export function Loader({ className, size = 'md', text }: LoaderProps) {
  const { fx } = useFxConfig();
  const gradId = useId();
  const px = SIZE_PX[size];

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex items-center justify-center gap-2.5', className)}
    >
      <motion.svg
        width={px}
        height={px}
        viewBox="0 0 32 32"
        aria-hidden="true"
        animate={
          fx === 'full'
            ? { scale: [0.94, 1.06, 0.94], y: [0, -1.5, 0] }
            : fx === 'lite'
              ? { opacity: [0.72, 1, 0.72] }
              : undefined
        }
        transition={
          fx === 'full'
            ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
            : fx === 'lite'
              ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
              : undefined
        }
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--brand-a)" />
            <stop offset="55%" stopColor="var(--brand-b)" />
            <stop offset="100%" stopColor="var(--brand-c)" />
          </linearGradient>
        </defs>
        <path
          d="M16 3C16 3 7 13.2 7 19.5C7 24.47 11.03 28.5 16 28.5C20.97 28.5 25 24.47 25 19.5C25 13.2 16 3 16 3Z"
          fill={`url(#${gradId})`}
        />
        <ellipse cx="12.8" cy="17.5" rx="2.1" ry="3.4" fill="rgba(255,255,255,0.42)" />
      </motion.svg>
      {text ? (
        <span className="text-sm text-[var(--ink-2)]">{text}</span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );
}

export function PageLoader({ text = 'Loading' }: { text?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader size="lg" text={text} />
    </div>
  );
}
