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

export function Atmosphere() {
  const pathname = usePathname() || '/';
  const topSegment = '/' + (pathname.split('/')[1] ?? '');
  const activeKey = ROUTE_ATMOSPHERE[topSegment] ?? 'calm';
  const [tabHidden, setTabHidden] = useState(false);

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

  return (
    <div
      className="atmo"
      aria-hidden="true"
      data-route={activeKey}
      data-hidden={tabHidden ? 'true' : 'false'}
    >
      {/* L0 canvas base + L1 per-route gradient washes + L3 patterns */}
      {ATMOSPHERE_KEYS.map((key) => (
        <div
          key={key}
          className={`atmo-layer atmo-${key}`}
          data-on={key === activeKey ? 'true' : 'false'}
        />
      ))}

      {/* L2 blurred animated liquid blobs (transform-only, paused on hidden tab / reduced motion) */}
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
