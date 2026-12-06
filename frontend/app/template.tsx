'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const NAV_ORDER = [
  '/',
  '/check',
  '/sandbox',
  '/overview',
  '/goals',
  '/insights',
  '/history',
  '/settings',
  '/data-sources',
];

let previousPath = '';
let lastClickOrigin: { x: number; y: number; ts: number } | null = null;
let clickListenerAttached = false;

function navIndex(path: string): number {
  const seg = '/' + (path.split('/')[1] ?? '');
  return NAV_ORDER.indexOf(seg);
}

function ensureClickOriginTracker() {
  if (typeof document === 'undefined' || clickListenerAttached) return;
  clickListenerAttached = true;
  document.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a[href]')) {
        lastClickOrigin = { x: e.clientX, y: e.clientY, ts: Date.now() };
      }
    },
    { passive: true, capture: true }
  );
}

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const rootRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<Animation | null>(null);

  useEffect(() => {
    ensureClickOriginTracker();
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    const prev = previousPath;
    previousPath = pathname;

    if (!el || !prev || prev === pathname) {
      return;
    }

    // Move focus to the new route's primary h1 cleanly
    const rafFocus = window.requestAnimationFrame(() => {
      const h1 = document.querySelector<HTMLElement>('main h1, h1');
      if (h1) {
        if (!h1.hasAttribute('tabindex')) {
          h1.setAttribute('tabindex', '-1');
        }
        h1.focus({ preventScroll: true });
      }
    });

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const supportsClip =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('clip-path', 'circle(50% at 50% 50%)');

    // Cancel any previous in-flight transition safely on rapid clicks
    if (animRef.current) {
      animRef.current.cancel();
      animRef.current = null;
    }

    if (reducedMotion || !supportsClip || typeof el.animate !== 'function') {
      // Reduced-motion / unsupported fallback: subtle instant settle without hiding content
      if (typeof el.animate === 'function' && !reducedMotion) {
        animRef.current = el.animate(
          [{ opacity: 0.94 }, { opacity: 1 }],
          { duration: 160, easing: 'ease-out' }
        );
      }
      return () => {
        window.cancelAnimationFrame(rafFocus);
        animRef.current?.cancel();
      };
    }

    const currIdx = navIndex(pathname);
    const prevIdx = navIndex(prev);
    const dir = currIdx >= 0 && prevIdx >= 0 ? Math.sign(currIdx - prevIdx) : 1;

    const freshOrigin =
      lastClickOrigin && Date.now() - lastClickOrigin.ts < 800
        ? lastClickOrigin
        : null;
    const ox = freshOrigin ? `${Math.round(freshOrigin.x)}px` : dir >= 0 ? '88%' : '12%';
    const oy = freshOrigin ? `${Math.round(freshOrigin.y)}px` : '18%';

    const anim = el.animate(
      [
        { clipPath: `circle(18% at ${ox} ${oy})` },
        { clipPath: `circle(155% at ${ox} ${oy})` },
      ],
      {
        duration: 380,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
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
      {children}
    </div>
  );
}
