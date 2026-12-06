'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const ROUTE_ATMOSPHERE: Record<string, string> = {
  '/': 'night',
  '/login': 'split',
  '/onboarding': 'calm',
  '/check': 'focus',
  '/app': 'focus',
  '/overview': 'horizon',
  '/dashboard': 'horizon',
  '/goals': 'deep',
  '/history': 'quiet',
  '/insights': 'chart',
  '/sandbox': 'blueprint',
  '/settings': 'quiet',
  '/data-sources': 'quiet',
  '/local-auth': 'quiet',
  '/design-system': 'calm',
};

const ATMOSPHERE_KEYS = [
  'night',
  'split',
  'calm',
  'focus',
  'horizon',
  'deep',
  'quiet',
  'chart',
  'blueprint',
] as const;

function isParallaxEligible(): boolean {
  if (typeof window === 'undefined') return false;
  const desktop = window.matchMedia?.('(min-width: 1024px)').matches;
  const fine = window.matchMedia?.('(pointer: fine)').matches;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!desktop || !fine || coarse || reduced) return false;

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return false;
  return true;
}

export function Atmosphere() {
  const pathname = usePathname() || '/';
  const topSegment = '/' + (pathname.split('/')[1] ?? '');
  const activeKey = ROUTE_ATMOSPHERE[topSegment] ?? 'calm';
  const [tabHidden, setTabHidden] = useState(false);
  const [parallaxActive, setParallaxActive] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.atmosphere = activeKey;
  }, [activeKey]);

  useEffect(() => {
    const syncVisibility = () => {
      setTabHidden(document.visibilityState === 'hidden');
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  // T2 Desktop-only depth parallax scene (lerp 0.08, disabled on coarse / reduced motion / low memory)
  useEffect(() => {
    const eligible = isParallaxEligible() && !tabHidden;
    setParallaxActive(eligible);

    if (!eligible) {
      document.documentElement.style.setProperty('--clar-px', '0px');
      document.documentElement.style.setProperty('--clar-py', '0px');
      return;
    }

    let rafId: number | null = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const tick = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.08;
      currentY += dy * 0.08;

      document.documentElement.style.setProperty('--clar-px', `${currentX.toFixed(2)}px`);
      document.documentElement.style.setProperty('--clar-py', `${currentY.toFixed(2)}px`);

      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      targetX = (e.clientX / vw - 0.5) * 28;
      targetY = (e.clientY / vh - 0.5) * 20;
      schedule();
    };

    const onMouseLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [tabHidden]);

  return (
    <div
      className="atmo"
      aria-hidden="true"
      data-route={activeKey}
      data-hidden={tabHidden ? 'true' : 'false'}
      data-parallax={parallaxActive ? 'active' : 'disabled'}
    >
      {/* L0 canvas base + L1 per-route gradient washes + L3 patterns */}
      {ATMOSPHERE_KEYS.map((key) => (
        <div
          key={key}
          className={`atmo-layer atmo-${key}`}
          data-on={key === activeKey ? 'true' : 'false'}
        />
      ))}

      {/* L2 blurred animated liquid blobs (depth 0.2 parallax + transform-only drift) */}
      <div className="atmo-blobs" data-route={activeKey}>
        <div className="atmo-blob atmo-blob-a" />
        <div className="atmo-blob atmo-blob-b" />
        <div className="atmo-blob atmo-blob-c" />
      </div>

      {/* Verdict aura (isolated to [data-verdict] on result screen) */}
      <div className="atmo-verdict" />

      {/* L4 SVG fractalNoise grain */}
      <div className="atmo-noise" />

      {/* L5 soft edge vignette */}
      <div className="atmo-vignette" />
    </div>
  );
}
