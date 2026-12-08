export type FrameCallback = (time: number, dt: number) => void;

export interface PointerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  active: boolean;
  pointerType: string;
  target: EventTarget | null;
}

export type PointerCallback = (state: PointerState) => void;
export type DowngradeListener = (medianFrameMs: number) => void;

const frameCallbacks = new Set<FrameCallback>();
const pointerCallbacks = new Set<PointerCallback>();
const downgradeListeners = new Set<DowngradeListener>();

let rafId: number | null = null;
let lastFrameTime = 0;
let visibilityBound = false;
let pointerBound = false;

// Adaptive downgrade tracking over 90 consecutive animated frames (Spec 9.1)
const DOWNGRADE_WINDOW = 90;
const DOWNGRADE_THRESHOLD_MS = 24;
let recentFrameDts: number[] = [];
let downgradeTriggeredForBurst = false;

const pointerState: PointerState = {
  x: -100,
  y: -100,
  vx: 0,
  vy: 0,
  speed: 0,
  active: false,
  pointerType: 'mouse',
  target: null,
};
let lastPointerSampleTime = 0;

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function recordFrameTiming(dt: number) {
  if (downgradeListeners.size === 0 || downgradeTriggeredForBurst) return;
  if (dt <= 0 || dt > 250) return;
  recentFrameDts.push(dt);
  if (recentFrameDts.length >= DOWNGRADE_WINDOW) {
    const med = median(recentFrameDts);
    recentFrameDts = [];
    if (med > DOWNGRADE_THRESHOLD_MS) {
      downgradeTriggeredForBurst = true;
      downgradeListeners.forEach((listener) => {
        try {
          listener(med);
        } catch {
          // Ignore listener errors
        }
      });
    }
  }
}

function stopLoop() {
  if (rafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(rafId);
  }
  rafId = null;
}

function loop(time: number) {
  if (typeof document !== 'undefined' && document.hidden) {
    stopLoop();
    return;
  }
  if (frameCallbacks.size === 0) {
    stopLoop();
    return;
  }

  const dt = lastFrameTime > 0 ? time - lastFrameTime : 16.67;
  lastFrameTime = time;

  recordFrameTiming(dt);

  frameCallbacks.forEach((cb) => {
    try {
      cb(time, dt);
    } catch {
      // Isolate callback failures so other animations continue cleanly
    }
  });

  if (frameCallbacks.size > 0 && !(typeof document !== 'undefined' && document.hidden)) {
    rafId = window.requestAnimationFrame(loop);
  } else {
    rafId = null;
  }
}

function ensureLoopRunning() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!visibilityBound) {
    visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopLoop();
        recentFrameDts = [];
      } else if (frameCallbacks.size > 0 && rafId === null) {
        lastFrameTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    });
  }
  if (frameCallbacks.size > 0 && rafId === null && !document.hidden) {
    lastFrameTime = performance.now();
    rafId = window.requestAnimationFrame(loop);
  }
}

/**
 * Subscribe to the single shared requestAnimationFrame loop (Spec 7.9, Appendix B5).
 * Automatically pauses when document.hidden is true.
 */
export function subscribe(cb: FrameCallback): () => void {
  if (typeof window === 'undefined') return () => {};
  frameCallbacks.add(cb);
  ensureLoopRunning();
  return () => {
    frameCallbacks.delete(cb);
    if (frameCallbacks.size === 0) {
      stopLoop();
      recentFrameDts = [];
    }
  };
}

export function subscribeAdaptiveDowngrade(listener: DowngradeListener): () => void {
  downgradeListeners.add(listener);
  return () => {
    downgradeListeners.delete(listener);
  };
}

export function resetAdaptiveDowngradeSampler() {
  recentFrameDts = [];
  downgradeTriggeredForBurst = false;
}

export function getActiveSubscriberCount(): number {
  return frameCallbacks.size;
}

function emitPointer() {
  pointerCallbacks.forEach((cb) => {
    try {
      cb(pointerState);
    } catch {
      // Ignore subscriber errors
    }
  });
}

function ensurePointerListeners() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || pointerBound) return;
  pointerBound = true;

  window.addEventListener(
    'pointermove',
    (e: PointerEvent) => {
      const now = performance.now();
      const dt = lastPointerSampleTime > 0 ? Math.max(1, now - lastPointerSampleTime) : 16;
      const dx = pointerState.active ? e.clientX - pointerState.x : 0;
      const dy = pointerState.active ? e.clientY - pointerState.y : 0;
      pointerState.x = e.clientX;
      pointerState.y = e.clientY;
      pointerState.vx = (dx / dt) * 16.67;
      pointerState.vy = (dy / dt) * 16.67;
      pointerState.speed = Math.hypot(pointerState.vx, pointerState.vy);
      pointerState.active = true;
      pointerState.pointerType = e.pointerType || 'mouse';
      pointerState.target = e.target;
      lastPointerSampleTime = now;
      emitPointer();
    },
    { passive: true }
  );

  document.addEventListener(
    'pointerleave',
    () => {
      pointerState.active = false;
      pointerState.vx = 0;
      pointerState.vy = 0;
      pointerState.speed = 0;
      pointerState.target = null;
      emitPointer();
    },
    { passive: true }
  );
}

/**
 * Subscribe to the single delegated passive pointer tracker.
 */
export function subscribePointer(cb: PointerCallback): () => void {
  if (typeof window === 'undefined') return () => {};
  ensurePointerListeners();
  pointerCallbacks.add(cb);
  return () => {
    pointerCallbacks.delete(cb);
  };
}

export function getPointerState(): Readonly<PointerState> {
  return pointerState;
}

/**
 * Cached element rect tracker using ResizeObserver + passive scroll dirtying.
 * Never calls getBoundingClientRect inside requestAnimationFrame ticks.
 */
export interface CachedRectTracker {
  observe: (el: HTMLElement) => void;
  unobserve: (el: HTMLElement) => void;
  getRect: (el: HTMLElement) => DOMRect | null;
  refresh: (el: HTMLElement) => DOMRect | null;
  disconnect: () => void;
}

export function createCachedRectTracker(): CachedRectTracker {
  const rects = new WeakMap<HTMLElement, DOMRect>();
  const dirty = new WeakSet<HTMLElement>();
  const observed = new Set<HTMLElement>();

  const measure = (el: HTMLElement): DOMRect | null => {
    if (typeof window === 'undefined') return null;
    const rect = el.getBoundingClientRect();
    rects.set(el, rect);
    dirty.delete(el);
    return rect;
  };

  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver((entries) => {
          for (const entry of entries) {
            const el = entry.target as HTMLElement;
            measure(el);
          }
        })
      : null;

  const markAllDirty = () => {
    observed.forEach((el) => dirty.add(el));
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('scroll', markAllDirty, { passive: true, capture: true });
    window.addEventListener('resize', markAllDirty, { passive: true });
  }

  return {
    observe(el: HTMLElement) {
      if (observed.has(el)) return;
      observed.add(el);
      ro?.observe(el);
      measure(el);
    },
    unobserve(el: HTMLElement) {
      observed.delete(el);
      ro?.unobserve(el);
    },
    getRect(el: HTMLElement): DOMRect | null {
      if (dirty.has(el) || !rects.has(el)) {
        return measure(el);
      }
      return rects.get(el) ?? null;
    },
    refresh(el: HTMLElement): DOMRect | null {
      return measure(el);
    },
    disconnect() {
      ro?.disconnect();
      observed.clear();
      if (typeof window !== 'undefined') {
        window.removeEventListener('scroll', markAllDirty, { capture: true });
        window.removeEventListener('resize', markAllDirty);
      }
    },
  };
}
