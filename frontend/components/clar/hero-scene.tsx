'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { useClarTheme } from '@/components/providers';
import { useFxConfig } from '@/lib/motion';
import {
  normalizeTheme,
  type ClarTheme,
  type ResolvedClarMode,
} from '@/lib/theme-config';
import { cn } from '@/lib/utils';

export interface HeroSceneProps {
  theme?: ClarTheme | string;
  mode?: ResolvedClarMode | string;
  className?: string;
}

export interface HeroSceneCanvasProps {
  theme: ClarTheme;
  mode: ResolvedClarMode;
  onFirstFrame: () => void;
  onContextLost: () => void;
}

const HeroSceneCanvas = dynamic<HeroSceneCanvasProps>(
  () => import('./hero-scene-canvas'),
  {
    ssr: false,
    loading: () => null,
  }
);

const THEME_LABELS: Record<ClarTheme, string> = {
  'indigo-night': 'Indigo Night',
  'ocean-ink': 'Ocean Ink',
  'violet-dusk': 'Violet Dusk',
  'graphite-ice': 'Graphite Ice',
  'clarity-classic': 'Clarity Classic',
};

function isHardwareEligibleForWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }

    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };

    if (nav.connection?.saveData) return false;
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) {
      return false;
    }
    if (
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 4
    ) {
      return false;
    }
    if (
      window.matchMedia?.('(pointer: coarse)').matches &&
      window.innerWidth < 768
    ) {
      return false;
    }

    const probe = document.createElement('canvas');
    const gl =
      probe.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      probe.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function getHeroPosterSrc(
  theme: ClarTheme,
  mode: ResolvedClarMode
): string {
  return `/posters/${theme}-${mode}.webp`;
}

export function HeroScene({ theme, mode, className }: HeroSceneProps) {
  const { theme: ctxTheme, resolvedMode: ctxMode } = useClarTheme();
  const { isFull } = useFxConfig();

  const resolvedTheme = normalizeTheme(theme ?? ctxTheme);
  const resolvedMode: ResolvedClarMode =
    mode === 'light' || mode === 'dark' ? mode : ctxMode;

  const [shouldMountWebGL, setShouldMountWebGL] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (!isFull || contextLost) {
      setShouldMountWebGL(false);
      setWebglReady(false);
      return;
    }

    let cancelled = false;
    let idleId: number | null = null;
    let timerId: number | null = null;

    const scheduleMount = () => {
      const checkAndMount = () => {
        if (cancelled) return;
        if (isHardwareEligibleForWebGL()) {
          setShouldMountWebGL(true);
        }
      };

      const win = window as Window & {
        requestIdleCallback?: (
          cb: IdleRequestCallback,
          opts?: IdleRequestOptions
        ) => number;
        cancelIdleCallback?: (id: number) => void;
      };

      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(checkAndMount, { timeout: 600 });
      } else {
        timerId = window.setTimeout(checkAndMount, 180);
      }
    };

    if (document.readyState === 'complete') {
      scheduleMount();
      return () => {
        cancelled = true;
        if (idleId !== null) {
          (
            window as Window & { cancelIdleCallback?: (id: number) => void }
          ).cancelIdleCallback?.(idleId);
        }
        if (timerId !== null) window.clearTimeout(timerId);
      };
    }

    const onLoad = () => {
      if (!cancelled) scheduleMount();
    };
    window.addEventListener('load', onLoad, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener('load', onLoad);
      if (idleId !== null) {
        (
          window as Window & { cancelIdleCallback?: (id: number) => void }
        ).cancelIdleCallback?.(idleId);
      }
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [isFull, contextLost]);

  const handleFirstFrame = useCallback(() => {
    setWebglReady(true);
  }, []);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
    setWebglReady(false);
    setShouldMountWebGL(false);
  }, []);

  const posterSrc = getHeroPosterSrc(resolvedTheme, resolvedMode);
  const showCanvas = shouldMountWebGL && isFull && !contextLost;

  return (
    <div
      data-testid="hero-scene"
      data-theme={resolvedTheme}
      data-mode={resolvedMode}
      data-webgl-active={showCanvas && webglReady ? 'true' : 'false'}
      className={cn(
        'relative w-full aspect-[4/3] overflow-hidden rounded-[var(--radius-hero,28px)] border border-line bg-panel shadow-[var(--shadow-lg)] select-none',
        className
      )}
    >
      {/* Pre-rendered local poster is the LCP element (zero layout shift, zero external URLs) */}
      <img
        src={posterSrc}
        alt={`Liquid-gold 24K coin hovering above a calm ${THEME_LABELS[resolvedTheme]} liquid surface`}
        width={960}
        height={720}
        decoding="sync"
        fetchPriority="high"
        className={cn(
          'absolute inset-0 h-full w-full object-cover pointer-events-none',
          contextLost
            ? 'opacity-100'
            : cn(
                'transition-opacity duration-500 ease-out',
                showCanvas && webglReady ? 'opacity-0' : 'opacity-100'
              )
        )}
      />

      {showCanvas && (
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-500 ease-out',
            webglReady ? 'opacity-100' : 'opacity-0'
          )}
        >
          <HeroSceneCanvas
            theme={resolvedTheme}
            mode={resolvedMode}
            onFirstFrame={handleFirstFrame}
            onContextLost={handleContextLost}
          />
        </div>
      )}
    </div>
  );
}

export default HeroScene;
