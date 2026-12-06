'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { HeroPoster } from './hero-poster';

const Hero3D = dynamic(() => import('./hero-3d'), {
  ssr: false,
  loading: () => <HeroPoster />,
});

function canRenderWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!window.matchMedia('(min-width: 768px)').matches) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function HeroScene({ hours = 16 }: { hours?: number }) {
  const [show3D, setShow3D] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const enable = () => {
      if (!cancelled && canRenderWebGL()) {
        setShow3D(true);
      }
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(enable, { timeout: 600 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(id);
      };
    }
    const t = window.setTimeout(enable, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, []);

  if (!show3D) {
    return <HeroPoster hours={hours} />;
  }

  return <Hero3D hours={hours} />;
}
