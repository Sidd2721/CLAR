'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const ROUTE_ATMOSPHERE: Record<string, string> = {
  '/': 'night',
  '/login': 'split',
  '/check': 'focus',
  '/app': 'focus',
  '/overview': 'dual',
  '/dashboard': 'dual',
  '/goals': 'horizon',
  '/history': 'quiet',
  '/insights': 'chart',
  '/sandbox': 'blueprint',
};

const ATMOSPHERE_KEYS = [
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

export function Atmosphere() {
  const pathname = usePathname() || '/';
  const topSegment = '/' + (pathname.split('/')[1] ?? '');
  const activeKey = ROUTE_ATMOSPHERE[topSegment] ?? 'calm';

  useEffect(() => {
    document.documentElement.dataset.atmosphere = activeKey;
  }, [activeKey]);

  return (
    <div className="atmo" aria-hidden="true">
      {ATMOSPHERE_KEYS.map((key) => (
        <div
          key={key}
          className={`atmo-layer atmo-${key}`}
          data-on={key === activeKey ? 'true' : 'false'}
        />
      ))}
      <div className="atmo-verdict" />
      <div className="atmo-noise" />
    </div>
  );
}
