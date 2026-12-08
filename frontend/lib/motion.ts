'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Transition } from 'motion/react';
import type { ResolvedClarFx } from './theme-config';

/**
 * Frozen Spec 7.1 Motion Tokens
 */
export const DURATIONS_MS = {
  instant: 90,
  fast: 160,
  base: 240,
  slow: 420,
  scene: 700,
} as const;

export const DURATIONS = {
  instant: 0.09,
  fast: 0.16,
  base: 0.24,
  slow: 0.42,
  scene: 0.7,
  // Backwards-compatible aliases used by existing components
  press: 0.09,
  hover: 0.16,
  settle: 0.24,
  expand: 0.24,
  route: 0.42,
} as const;

export const EASE_STANDARD = [0.2, 0, 0, 1] as const;
export const EASE_EXPRESSIVE = [0.16, 1, 0.3, 1] as const;

/** Backwards-compatible easing aliases */
export const ease = EASE_EXPRESSIVE;
export const easeLiquid = EASE_EXPRESSIVE;

export const spring = {
  snappy: { type: 'spring', stiffness: 520, damping: 38 } as const,
  soft: { type: 'spring', stiffness: 260, damping: 28 } as const,
  liquid: { type: 'spring', stiffness: 170, damping: 18, mass: 1.1 } as const,
  heavy: { type: 'spring', stiffness: 120, damping: 22 } as const,
  /** Backwards-compatible alias */
  bouncy: { type: 'spring', stiffness: 300, damping: 18 } as const,
} as const;

export type SpringPresetName = keyof typeof spring;

/**
 * Read active resolved effect tier directly from the DOM (safe in SSR).
 */
export function getActiveFxTier(): ResolvedClarFx {
  if (typeof window === 'undefined') return 'full';
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return 'off';
  }
  const attr = document.documentElement.dataset.fx;
  if (attr === 'full' || attr === 'lite' || attr === 'off') {
    return attr;
  }
  return 'full';
}

/**
 * Tier-aware transition helper (Appendix B7 + Spec 9.1).
 * - full: returns the requested spring preset
 * - lite: returns a short 150ms standard ease transition
 * - off: returns an instant 0ms transition
 */
export function getMotionTransition(
  preset: SpringPresetName | 'fade' = 'liquid',
  fx: ResolvedClarFx = getActiveFxTier()
): Transition {
  if (fx === 'off') {
    return { duration: 0 };
  }
  if (fx === 'lite' || preset === 'fade') {
    return { duration: 0.15, ease: EASE_STANDARD };
  }
  return spring[preset];
}

/**
 * Hook returning live effect tier flags and tier-gated transition helpers.
 */
export function useFxConfig() {
  const [fx, setFx] = useState<ResolvedClarFx>('full');

  useEffect(() => {
    const sync = () => {
      setFx(getActiveFxTier());
    };
    sync();

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === 'data-fx') {
          sync();
          break;
        }
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-fx'],
    });

    const mql = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    mql?.addEventListener?.('change', sync);

    return () => {
      observer.disconnect();
      mql?.removeEventListener?.('change', sync);
    };
  }, []);

  const transition = useCallback(
    (preset: SpringPresetName | 'fade' = 'liquid') => getMotionTransition(preset, fx),
    [fx]
  );

  return {
    fx,
    isFull: fx === 'full',
    isLite: fx === 'lite',
    isOff: fx === 'off',
    transition,
  };
}

/** Stagger capped at 40ms per item per Spec 7.6 */
export const stagger = (step = 0.04) => ({
  hidden: {},
  show: {
    transition: {
      staggerChildren: Math.min(0.04, step),
      delayChildren: 0.04,
    },
  },
});

export const rise = {
  hidden: { opacity: 1, y: 8 },
  show: { opacity: 1, y: 0, transition: spring.snappy },
};
