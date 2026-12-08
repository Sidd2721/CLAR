'use client';

import { getActiveFxTier } from './motion';

export type RouteDirection = 'forward' | 'back' | 'tab' | 'none';

const NAV_ORDER = [
  '/',
  '/login',
  '/onboarding',
  '/check',
  '/overview',
  '/goals',
  '/insights',
  '/history',
  '/sandbox',
  '/settings',
  '/data-sources',
] as const;

let lastPointerOrigin: { x: number; y: number; ts: number } | null = null;
let originTrackerAttached = false;

export function attachRouteOriginTracker(): void {
  if (typeof document === 'undefined' || originTrackerAttached) return;
  originTrackerAttached = true;
  document.addEventListener(
    'pointerdown',
    (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a[href], button[data-route-trigger]')) {
        lastPointerOrigin = { x: e.clientX, y: e.clientY, ts: Date.now() };
      }
    },
    { passive: true, capture: true }
  );
}

export function getLastPointerOrigin(maxAgeMs = 900): { x: number; y: number } | null {
  if (!lastPointerOrigin) return null;
  if (Date.now() - lastPointerOrigin.ts > maxAgeMs) return null;
  return { x: lastPointerOrigin.x, y: lastPointerOrigin.y };
}

export function getRouteDirection(fromPath: string, toPath: string): RouteDirection {
  const normFrom = '/' + (fromPath.split('/')[1] ?? '');
  const normTo = '/' + (toPath.split('/')[1] ?? '');
  if (normFrom === normTo) return 'none';
  const fromIdx = NAV_ORDER.indexOf(normFrom as (typeof NAV_ORDER)[number]);
  const toIdx = NAV_ORDER.indexOf(normTo as (typeof NAV_ORDER)[number]);
  if (fromIdx === -1 || toIdx === -1) return 'forward';
  return toIdx > fromIdx ? 'forward' : 'back';
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}

type DocumentWithVT = Document & {
  startViewTransition?: (cb: () => void | Promise<void>) => ViewTransitionLike;
};

let crossfadeTimer: number | null = null;

/**
 * Liquid circular reveal for theme/mode switches (Appendix B4).
 * Applies DOM updates synchronously inside startViewTransition when fx === 'full'.
 * Falls back to a 200ms surface variable crossfade in 'lite', or instant swap in 'off'.
 */
export function switchThemeWithReveal(
  apply: () => void,
  x?: number,
  y?: number
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    apply();
    return;
  }

  const root = document.documentElement;
  const fx = getActiveFxTier();
  const doc = document as DocumentWithVT;

  if (fx === 'off' || typeof doc.startViewTransition !== 'function' || fx !== 'full') {
    if (fx === 'lite') {
      root.classList.add('clar-theme-crossfade');
      if (crossfadeTimer !== null) window.clearTimeout(crossfadeTimer);
      crossfadeTimer = window.setTimeout(() => {
        root.classList.remove('clar-theme-crossfade');
        crossfadeTimer = null;
      }, 240);
    }
    apply();
    return;
  }

  const ox = typeof x === 'number' && Number.isFinite(x) ? x : window.innerWidth / 2;
  const oy = typeof y === 'number' && Number.isFinite(y) ? y : window.innerHeight / 2;
  const radius = Math.hypot(
    Math.max(ox, window.innerWidth - ox),
    Math.max(oy, window.innerHeight - oy)
  );

  root.dataset.vtKind = 'theme';
  let transition: ViewTransitionLike | null = null;
  try {
    transition = doc.startViewTransition(() => {
      apply();
    });
  } catch {
    delete root.dataset.vtKind;
    apply();
    return;
  }

  transition.ready
    .then(() => {
      if (typeof root.animate !== 'function') return;
      root.animate(
        {
          clipPath: [`circle(0px at ${ox}px ${oy}px)`, `circle(${radius}px at ${ox}px ${oy}px)`],
        },
        {
          duration: 600,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {
      // Ignore interrupted transitions safely
    });

  transition.finished
    .finally(() => {
      delete root.dataset.vtKind;
    })
    .catch(() => {
      delete root.dataset.vtKind;
    });
}

/**
 * Direction-aware ViewTransition wrapper for route or subview changes (Spec 7.2).
 * Never blocks navigation; resolves cleanly if unsupported or interrupted.
 */
export function startRouteViewTransition(
  update: () => void | Promise<void>,
  options: { direction?: RouteDirection; x?: number; y?: number } = {}
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    void update();
    return;
  }

  const root = document.documentElement;
  const fx = getActiveFxTier();
  const doc = document as DocumentWithVT;

  if (fx !== 'full' || typeof doc.startViewTransition !== 'function') {
    void update();
    return;
  }

  const dir = options.direction ?? 'forward';
  root.dataset.vtKind = 'route';
  root.dataset.vtDir = dir;

  let transition: ViewTransitionLike | null = null;
  try {
    transition = doc.startViewTransition(update);
  } catch {
    delete root.dataset.vtKind;
    delete root.dataset.vtDir;
    void update();
    return;
  }

  if (dir === 'forward' || dir === 'back') {
    const origin =
      typeof options.x === 'number' && typeof options.y === 'number'
        ? { x: options.x, y: options.y }
        : getLastPointerOrigin();
    if (origin) {
      const radius = Math.hypot(
        Math.max(origin.x, window.innerWidth - origin.x),
        Math.max(origin.y, window.innerHeight - origin.y)
      );
      transition.ready
        .then(() => {
          if (typeof root.animate !== 'function') return;
          root.animate(
            dir === 'forward'
              ? [
                  {
                    clipPath: `circle(18% at ${origin.x}px ${origin.y}px)`,
                    opacity: 0.92,
                  },
                  {
                    clipPath: `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
                    opacity: 1,
                  },
                ]
              : [{ opacity: 0.9 }, { opacity: 1 }],
            {
              duration: 360,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {});
    }
  }

  transition.finished
    .finally(() => {
      delete root.dataset.vtKind;
      delete root.dataset.vtDir;
    })
    .catch(() => {
      delete root.dataset.vtKind;
      delete root.dataset.vtDir;
    });
}
