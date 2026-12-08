'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getActiveFxTier } from '@/lib/motion';
import {
  attachRouteOriginTracker,
  getLastPointerOrigin,
  getRouteDirection,
} from '@/lib/view-transitions';

let previousPath = '';

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const rootRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<Animation | null>(null);
  const [routeAnnouncement, setRouteAnnouncement] = useState('');

  useEffect(() => {
    attachRouteOriginTracker();
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    const prev = previousPath;
    previousPath = pathname;

    if (!el || !prev || prev === pathname) {
      return;
    }

    // Move focus to the new route's primary h1 and announce route politely (Spec 8.1)
    const rafFocus = window.requestAnimationFrame(() => {
      const h1 = document.querySelector<HTMLElement>('main h1, h1');
      if (h1) {
        if (!h1.hasAttribute('tabindex')) {
          h1.setAttribute('tabindex', '-1');
        }
        h1.focus({ preventScroll: true });
      }
      const label = h1?.textContent?.trim() || document.title || pathname;
      setRouteAnnouncement(`Navigated to ${label}`);
    });

    if (animRef.current) {
      animRef.current.cancel();
      animRef.current = null;
    }

    const fx = getActiveFxTier();
    if (fx === 'off' || typeof el.animate !== 'function') {
      return () => {
        window.cancelAnimationFrame(rafFocus);
        animRef.current?.cancel();
      };
    }

    const supportsClip =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('clip-path', 'circle(50% at 50% 50%)');

    // Lite tier or unsupported clip-path: calm short crossfade (at most 160ms)
    if (fx === 'lite' || !supportsClip) {
      animRef.current = el.animate([{ opacity: 0.92 }, { opacity: 1 }], {
        duration: 160,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
      return () => {
        window.cancelAnimationFrame(rafFocus);
        animRef.current?.cancel();
      };
    }

    const dir = getRouteDirection(prev, pathname);
    const origin = getLastPointerOrigin();
    const ox = origin ? `${Math.round(origin.x)}px` : dir === 'back' ? '12%' : '88%';
    const oy = origin ? `${Math.round(origin.y)}px` : '18%';

    const anim = el.animate(
      [
        { clipPath: `circle(18% at ${ox} ${oy})`, opacity: 0.94 },
        { clipPath: `circle(155% at ${ox} ${oy})`, opacity: 1 },
      ],
      {
        duration: 360,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }
    );
    animRef.current = anim;
    anim.onfinish = () => {
      if (animRef.current === anim) animRef.current = null;
    };
    anim.oncancel = () => {
      if (animRef.current === anim) animRef.current = null;
    };

    return () => {
      window.cancelAnimationFrame(rafFocus);
      anim.cancel();
    };
  }, [pathname]);

  return (
    <div ref={rootRef} className="flex-1 flex flex-col">
      <div
        id="clar-route-announcer"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {routeAnnouncement}
      </div>
      {children}
    </div>
  );
}
