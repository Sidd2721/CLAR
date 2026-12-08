'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { subscribe, subscribePointer } from '@/lib/scheduler';
import { useFxConfig } from '@/lib/motion';

export type AtmosphereName =
  | 'night'
  | 'split'
  | 'focus'
  | 'dual'
  | 'horizon'
  | 'quiet'
  | 'chart'
  | 'blueprint'
  | 'calm';

const ROUTE_ATMOSPHERE: Record<string, AtmosphereName> = {
  '/': 'night',
  '/login': 'split',
  '/onboarding': 'calm',
  '/check': 'focus',
  '/app': 'focus',
  '/overview': 'horizon',
  '/dashboard': 'horizon',
  '/goals': 'quiet',
  '/history': 'quiet',
  '/insights': 'chart',
  '/sandbox': 'blueprint',
  '/settings': 'calm',
  '/data-sources': 'calm',
  '/local-auth': 'calm',
  '/design-system': 'calm',
};

const ATMOSPHERE_KEYS: readonly AtmosphereName[] = [
  'night',
  'split',
  'focus',
  'dual',
  'horizon',
  'quiet',
  'chart',
  'blueprint',
  'calm',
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
  const baseKey: AtmosphereName = ROUTE_ATMOSPHERE[topSegment] ?? 'calm';
  const { fx } = useFxConfig();

  const [hasVerdict, setHasVerdict] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [parallaxActive, setParallaxActive] = useState(false);

  // Switch /check from 'focus' to 'dual' when a verdict is displayed
  useEffect(() => {
    const syncVerdict = () => {
      setHasVerdict(Boolean(document.documentElement.dataset.verdict));
    };
    syncVerdict();
    const obs = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === 'data-verdict') {
          syncVerdict();
          break;
        }
      }
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-verdict'],
    });
    return () => obs.disconnect();
  }, []);

  const activeKey: AtmosphereName =
    baseKey === 'focus' && hasVerdict ? 'dual' : baseKey;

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

  // Desktop-only pointer parallax (<= 12px max) driven by the single shared scheduler
  useEffect(() => {
    const eligible = fx === 'full' && isParallaxEligible() && !tabHidden;
    setParallaxActive(eligible);

    if (!eligible) {
      document.documentElement.style.setProperty('--clar-px', '0px');
      document.documentElement.style.setProperty('--clar-py', '0px');
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let unsubFrame: (() => void) | null = null;

    const ensureFrame = () => {
      if (unsubFrame) return;
      unsubFrame = subscribe(() => {
        const dx = targetX - currentX;
        const dy = targetY - currentY;
        currentX += dx * 0.08;
        currentY += dy * 0.08;

        document.documentElement.style.setProperty('--clar-px', `${currentX.toFixed(2)}px`);
        document.documentElement.style.setProperty('--clar-py', `${currentY.toFixed(2)}px`);

        if (Math.abs(dx) <= 0.05 && Math.abs(dy) <= 0.05 && unsubFrame) {
          unsubFrame();
          unsubFrame = null;
        }
      });
    };

    const unsubPointer = subscribePointer((state) => {
      if (!state.active) {
        targetX = 0;
        targetY = 0;
        ensureFrame();
        return;
      }
      if (state.pointerType !== 'mouse') return;
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      // Bounded to <= 12px per Spec 6.10
      targetX = Math.max(-12, Math.min(12, (state.x / vw - 0.5) * 24));
      targetY = Math.max(-12, Math.min(12, (state.y / vh - 0.5) * 24));
      ensureFrame();
    });

    return () => {
      unsubPointer();
      unsubFrame?.();
    };
  }, [fx, tabHidden]);

  if (fx === 'off') {
    return (
      <div
        className="atmo"
        aria-hidden="true"
        data-route={activeKey}
        data-hidden={tabHidden ? 'true' : 'false'}
        data-parallax="disabled"
      />
    );
  }

  return (
    <div
      className="atmo"
      aria-hidden="true"
      data-route={activeKey}
      data-hidden={tabHidden ? 'true' : 'false'}
      data-parallax={parallaxActive ? 'active' : 'disabled'}
    >
      {ATMOSPHERE_KEYS.map((key) => (
        <div
          key={key}
          className={`atmo-layer atmo-${key}`}
          data-on={key === activeKey ? 'true' : 'false'}
        />
      ))}

      <div className="atmo-blobs" data-route={activeKey}>
        <div className="atmo-blob atmo-blob-a" />
        <div className="atmo-blob atmo-blob-b" />
        <div className="atmo-blob atmo-blob-c" />
      </div>

      <div className="atmo-aurora" />
      <div className="atmo-verdict" />
      <div className="atmo-noise" />
      <div className="atmo-vignette" />
    </div>
  );
}
