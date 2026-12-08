'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export function isWebKitBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const hasWebKit = /AppleWebKit/i.test(ua);
  const isChromiumOrEdge = /Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/i.test(ua);
  return hasWebKit && !isChromiumOrEdge;
}

export function useSupportsGoo(): boolean {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || isWebKitBrowser()) {
      setSupported(false);
      return;
    }
    setSupported(true);
  }, []);

  return supported;
}

/**
 * Global hidden SVG goo filters (Appendix B3, Spec 6).
 * Strictly applied ONLY to small `aria-hidden` shape layers (never wrap text).
 */
export function LiquidGooFilter() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      className="pointer-events-none fixed left-0 top-0 h-0 w-0 overflow-hidden"
    >
      <defs>
        <filter id="clar-goo" x="-20%" y="-50%" width="140%" height="200%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>

        <filter
          id="clar-goo-nav"
          x="-20%"
          y="-50%"
          width="140%"
          height="200%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>

        <filter
          id="clar-goo-cursor"
          x="-25%"
          y="-25%"
          width="150%"
          height="150%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>

        <filter
          id="clar-goo-orb"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 17 -7"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Small shape-only gooey droplet pair with automatic plain-pill Safari/WebKit fallback.
 */
export function GooShapeAccent({
  active = false,
  className,
}: {
  active?: boolean;
  className?: string;
}) {
  const supportsGoo = useSupportsGoo();

  if (!supportsGoo) {
    return (
      <span
        aria-hidden="true"
        data-goo-mode="plain-pill"
        className={cn(
          'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 transition-all duration-200',
          className
        )}
      >
        <span
          className={cn(
            'h-2.5 rounded-full transition-all duration-200',
            active ? 'w-5 bg-[var(--brand)]' : 'w-2.5 bg-[var(--ink-3)]/45'
          )}
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      data-goo-mode="svg-goo"
      className={cn('clar-goo-layer inline-flex items-center relative w-8 h-4', className)}
    >
      <span
        className={cn(
          'absolute left-0.5 top-0.5 h-3 w-3 rounded-full transition-transform duration-300',
          active ? 'translate-x-2 bg-[var(--brand)]' : 'translate-x-0 bg-[var(--ink-3)]/50'
        )}
      />
      <span
        className={cn(
          'absolute left-1.5 top-0.5 h-3 w-3 rounded-full transition-transform duration-300',
          active ? 'translate-x-2.5 scale-110 bg-[var(--teal)]' : 'translate-x-0 bg-[var(--ink-3)]/40'
        )}
      />
    </span>
  );
}
