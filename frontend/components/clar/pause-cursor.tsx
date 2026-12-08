'use client';

import { useEffect, useRef, useState } from 'react';
import { useClarTheme } from '@/components/providers';
import { useSupportsGoo } from './liquid-goo';
import {
  createCachedRectTracker,
  subscribe,
  subscribePointer,
  type PointerState,
} from '@/lib/scheduler';

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  bornAt: number;
}

interface OrbRipple {
  x: number;
  y: number;
  bornAt: number;
}

const HALO_BASE_SIZE = 28;
const CANVAS_SIZE = 160;
const HALF_CANVAS = CANVAS_SIZE / 2;
const MAX_DROPLETS = 12;
const DROPLET_LIFE_MS = 400;
const SPEED_THRESHOLD = 6.5;
const RIPPLE_LIFE_MS = 520;

const SNAP_SELECTOR =
  'a[href], button:not(:disabled), [role="button"]:not([aria-disabled="true"]), [role="tab"], [role="menuitem"], [role="radio"], [role="switch"], [data-cursor="snap"]';
const TEXT_INPUT_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"], [data-cursor="text"]';
const RIBBON_SELECTOR = '[data-cursor="ribbon"], .ribbon-seg';
const ORB_SELECTOR = '[data-cursor="orb"], .orb';

function readCursorColors(): { primary: string; secondary: string } {
  if (typeof document === 'undefined') {
    return { primary: '#0EA5E9', secondary: '#14B8A6' };
  }
  const styles = getComputedStyle(document.documentElement);
  const primary =
    styles.getPropertyValue('--brand-b').trim() ||
    styles.getPropertyValue('--brand-btn').trim() ||
    '#0EA5E9';
  const secondary =
    styles.getPropertyValue('--brand-c').trim() || primary;
  return { primary, secondary };
}

export function PauseCursor() {
  const { fx, cursorEnabled, theme, resolvedMode } = useClarTheme();
  const supportsGoo = useSupportsGoo();

  const [eligible, setEligible] = useState(false);

  const haloRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rippleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const colorsRef = useRef(readCursorColors());

  useEffect(() => {
    colorsRef.current = readCursorColors();
  }, [theme, resolvedMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const evaluate = () => {
      const fine = window.matchMedia?.('(pointer: fine)').matches ?? false;
      const reduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const forced =
        window.matchMedia?.('(forced-colors: active)').matches ?? false;
      setEligible(
        fine && !reduced && !forced && fx === 'full' && cursorEnabled
      );
    };

    evaluate();

    const fineMql = window.matchMedia?.('(pointer: fine)');
    const motionMql = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const forcedMql = window.matchMedia?.('(forced-colors: active)');

    fineMql?.addEventListener?.('change', evaluate);
    motionMql?.addEventListener?.('change', evaluate);
    forcedMql?.addEventListener?.('change', evaluate);

    return () => {
      fineMql?.removeEventListener?.('change', evaluate);
      motionMql?.removeEventListener?.('change', evaluate);
      forcedMql?.removeEventListener?.('change', evaluate);
    };
  }, [fx, cursorEnabled]);

  useEffect(() => {
    if (!eligible || typeof window === 'undefined') return;

    const rectTracker = createCachedRectTracker();
    const droplets: Droplet[] = [];
    const ripples: OrbRipple[] = [];

    let unsubLoop: (() => void) | null = null;
    let pointerX = -200;
    let pointerY = -200;
    let visible = false;
    let pressed = false;
    let targetOpacity = 0;
    let currentOpacity = 0;

    // Halo liquid spring state
    let haloX = -200;
    let haloY = -200;
    let velX = 0;
    let velY = 0;
    let haloW = HALO_BASE_SIZE;
    let haloH = HALO_BASE_SIZE;
    let haloRadius = 9999;

    let targetX = -200;
    let targetY = -200;
    let targetW = HALO_BASE_SIZE;
    let targetH = HALO_BASE_SIZE;
    let targetRadius = 9999;

    let stretchX = 1;
    let stretchY = 1;
    let targetStretchX = 1;
    let targetStretchY = 1;

    let lastEmitAt = 0;
    let lastOrbEl: HTMLElement | null = null;
    let lastOrbRippleAt = 0;
    let observedSnapEl: HTMLElement | null = null;

    const emitOrbRipple = (x: number, y: number, now: number, orbEl?: HTMLElement | null) => {
      if (now - lastOrbRippleAt < 260) return;
      lastOrbRippleAt = now;
      ripples.push({ x, y, bornAt: now });
      if (ripples.length > 4) ripples.shift();
      if (orbEl) {
        orbEl.dispatchEvent(
          new CustomEvent('clar:orb-ripple', {
            bubbles: true,
            detail: { clientX: x, clientY: y },
          })
        );
      }
    };

    const stopLoopIfIdle = () => {
      if (unsubLoop) {
        unsubLoop();
        unsubLoop = null;
      }
    };

    const tick = (now: number, rawDt: number) => {
      const dt = Math.min(0.036, Math.max(0.004, rawDt / 1000));

      // Underdamped liquid spring for halo center
      const stiffness = 195;
      const damping = 20;
      const ax = (targetX - haloX) * stiffness - velX * damping;
      const ay = (targetY - haloY) * stiffness - velY * damping;
      velX += ax * dt;
      velY += ay * dt;
      haloX += velX * dt;
      haloY += velY * dt;

      const lerpFactor = Math.min(1, dt * 14);
      haloW += (targetW - haloW) * lerpFactor;
      haloH += (targetH - haloH) * lerpFactor;
      haloRadius += (targetRadius - haloRadius) * lerpFactor;
      currentOpacity += (targetOpacity - currentOpacity) * Math.min(1, dt * 16);

      const pressScaleX = pressed ? 1.15 : 1;
      const pressScaleY = pressed ? 0.84 : 1;
      stretchX += (targetStretchX * pressScaleX - stretchX) * lerpFactor;
      stretchY += (targetStretchY * pressScaleY - stretchY) * lerpFactor;

      if (haloRef.current) {
        const left = haloX - haloW / 2;
        const top = haloY - haloH / 2;
        haloRef.current.style.opacity = currentOpacity.toFixed(3);
        haloRef.current.style.width = `${haloW.toFixed(1)}px`;
        haloRef.current.style.height = `${haloH.toFixed(1)}px`;
        haloRef.current.style.borderRadius = `${Math.round(haloRadius)}px`;
        haloRef.current.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) scale(${stretchX.toFixed(3)}, ${stretchY.toFixed(3)})`;
      }

      // Draw following 160px metaball canvas
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.transform = `translate3d(${(pointerX - HALF_CANVAS).toFixed(1)}px, ${(pointerY - HALF_CANVAS).toFixed(1)}px, 0)`;
        canvas.style.opacity = visible && targetOpacity > 0.25 ? '1' : '0';

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
          const { primary, secondary } = colorsRef.current;

          for (let i = droplets.length - 1; i >= 0; i--) {
            const d = droplets[i];
            const age = now - d.bornAt;
            if (age >= DROPLET_LIFE_MS) {
              droplets.splice(i, 1);
              continue;
            }
            const t = age / DROPLET_LIFE_MS;
            const alpha = (1 - t) * 0.72;
            const r = Math.max(0.5, d.radius * (1 - t * 0.68));
            d.x += d.vx * dt * 24;
            d.y += d.vy * dt * 24;
            d.vx *= 0.92;
            d.vy *= 0.92;

            const cx = HALF_CANVAS + (d.x - pointerX);
            const cy = HALF_CANVAS + (d.y - pointerY);
            if (cx < -20 || cx > CANVAS_SIZE + 20 || cy < -20 || cy > CANVAS_SIZE + 20) {
              continue;
            }
            ctx.globalAlpha = alpha;
            ctx.fillStyle = i % 2 === 0 ? primary : secondary;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }

      // Draw orb ripple rings on small following ripple canvas
      const rippleCanvas = rippleCanvasRef.current;
      if (rippleCanvas) {
        const rCtx = rippleCanvas.getContext('2d');
        if (rCtx) {
          rippleCanvas.style.transform = `translate3d(${(pointerX - HALF_CANVAS).toFixed(1)}px, ${(pointerY - HALF_CANVAS).toFixed(1)}px, 0)`;
          rCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
          const { primary } = colorsRef.current;
          for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            const age = now - rp.bornAt;
            if (age >= RIPPLE_LIFE_MS) {
              ripples.splice(i, 1);
              continue;
            }
            const progress = age / RIPPLE_LIFE_MS;
            const radius = 10 + progress * 34;
            const cx = HALF_CANVAS + (rp.x - pointerX);
            const cy = HALF_CANVAS + (rp.y - pointerY);
            rCtx.globalAlpha = (1 - progress) * 0.65;
            rCtx.strokeStyle = primary;
            rCtx.lineWidth = 1.75;
            rCtx.beginPath();
            rCtx.arc(cx, cy, radius, 0, Math.PI * 2);
            rCtx.stroke();
          }
          rCtx.globalAlpha = 1;
        }
      }

      const settled =
        Math.abs(targetX - haloX) < 0.25 &&
        Math.abs(targetY - haloY) < 0.25 &&
        Math.abs(velX) < 0.6 &&
        Math.abs(velY) < 0.6 &&
        Math.abs(targetW - haloW) < 0.25 &&
        Math.abs(targetH - haloH) < 0.25 &&
        Math.abs(targetOpacity - currentOpacity) < 0.015 &&
        Math.abs(targetStretchX * pressScaleX - stretchX) < 0.01 &&
        Math.abs(targetStretchY * pressScaleY - stretchY) < 0.01 &&
        droplets.length === 0 &&
        ripples.length === 0;

      if (settled) {
        stopLoopIfIdle();
      }
    };

    const ensureLoop = () => {
      if (!unsubLoop) {
        unsubLoop = subscribe(tick);
      }
    };

    const handlePointerState = (state: PointerState) => {
      if (!state.active || state.pointerType !== 'mouse') {
        visible = false;
        targetOpacity = 0;
        lastOrbEl = null;
        ensureLoop();
        return;
      }

      const now = performance.now();
      pointerX = state.x;
      pointerY = state.y;

      if (haloX < -100) {
        haloX = pointerX;
        haloY = pointerY;
      }

      const targetEl = state.target as Element | null;
      const isHiddenTarget = Boolean(
        targetEl?.closest?.('iframe, [data-cursor="none"]')
      );

      if (isHiddenTarget) {
        visible = false;
        targetOpacity = 0;
        targetW = HALO_BASE_SIZE;
        targetH = HALO_BASE_SIZE;
        targetRadius = 9999;
        targetStretchX = 1;
        targetStretchY = 1;
        lastOrbEl = null;
        ensureLoop();
        return;
      }

      visible = true;

      const textInput = targetEl?.closest?.(TEXT_INPUT_SELECTOR);
      const ribbonEl = targetEl?.closest?.(RIBBON_SELECTOR);
      const orbEl = targetEl?.closest?.(ORB_SELECTOR) as HTMLElement | null;
      const snapEl = targetEl?.closest?.(SNAP_SELECTOR) as HTMLElement | null;

      if (textInput) {
        targetOpacity = 0.2;
        targetW = HALO_BASE_SIZE * 0.72;
        targetH = HALO_BASE_SIZE * 1.08;
        targetRadius = 8;
        targetX = pointerX;
        targetY = pointerY;
        targetStretchX = 1;
        targetStretchY = 1;
      } else if (snapEl) {
        if (observedSnapEl !== snapEl) {
          if (observedSnapEl) rectTracker.unobserve(observedSnapEl);
          rectTracker.observe(snapEl);
          observedSnapEl = snapEl;
        }
        const rect = rectTracker.getRect(snapEl);
        if (rect && rect.width > 0 && rect.height > 0 && rect.width <= 360) {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          // Subtle magnetic pull between target center and pointer
          targetX = cx + (pointerX - cx) * 0.24;
          targetY = cy + (pointerY - cy) * 0.24;
          targetW = rect.width + 8;
          targetH = rect.height + 6;
          targetRadius = Math.min(18, Math.max(10, Math.min(rect.width, rect.height) * 0.35));
          targetOpacity = 0.78;
          targetStretchX = 1;
          targetStretchY = 1;
        } else {
          targetX = pointerX;
          targetY = pointerY;
          targetW = HALO_BASE_SIZE * 1.2;
          targetH = HALO_BASE_SIZE * 1.2;
          targetRadius = 9999;
          targetOpacity = 0.78;
          targetStretchX = 1;
          targetStretchY = 1;
        }
      } else {
        targetX = pointerX;
        targetY = pointerY;
        targetW = HALO_BASE_SIZE;
        targetH = HALO_BASE_SIZE;
        targetRadius = 9999;
        targetOpacity = 0.72;

        if (ribbonEl) {
          const speedBoost = Math.min(0.55, Math.abs(state.vx) * 0.03);
          targetStretchX = 1.38 + speedBoost;
          targetStretchY = 0.74;
        } else {
          targetStretchX = 1;
          targetStretchY = 1;
        }
      }

      // Verdict Orb ripple interaction
      if (orbEl) {
        if (orbEl !== lastOrbEl) {
          emitOrbRipple(pointerX, pointerY, now, orbEl);
        }
        lastOrbEl = orbEl;
      } else {
        lastOrbEl = null;
      }

      // Emit metaball droplets only when velocity exceeds threshold
      if (!textInput && state.speed > SPEED_THRESHOLD && now - lastEmitAt > 26) {
        lastEmitAt = now;
        const speedNorm = Math.min(2.2, state.speed / 12);
        droplets.push({
          x: pointerX - state.vx * 0.35,
          y: pointerY - state.vy * 0.35,
          vx: -state.vx * 0.08 + (Math.random() - 0.5) * 0.8,
          vy: -state.vy * 0.08 + (Math.random() - 0.5) * 0.8,
          radius: 4.5 + speedNorm * 2.8,
          bornAt: now,
        });
        if (droplets.length > MAX_DROPLETS) {
          droplets.shift();
        }
      }

      ensureLoop();
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pressed = true;
      const targetEl = e.target as Element | null;
      const orbEl = targetEl?.closest?.(ORB_SELECTOR) as HTMLElement | null;
      if (orbEl) {
        emitOrbRipple(e.clientX, e.clientY, performance.now(), orbEl);
      }
      ensureLoop();
    };

    const handlePointerUp = () => {
      if (!pressed) return;
      pressed = false;
      ensureLoop();
    };

    const handleBlur = () => {
      visible = false;
      pressed = false;
      targetOpacity = 0;
      ensureLoop();
    };

    const unsubPointer = subscribePointer(handlePointerState);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('blur', handleBlur, { passive: true });

    return () => {
      stopLoopIfIdle();
      unsubPointer();
      rectTracker.disconnect();
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [eligible]);

  if (!eligible) return null;

  return (
    <div
      aria-hidden="true"
      data-liquid-cursor="active"
      className="pointer-events-none fixed inset-0 z-[45] overflow-hidden"
    >
      {/* 160x160 following canvas for up to 12 metaball droplets through #clar-goo-cursor */}
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className={
          supportsGoo
            ? 'clar-goo-cursor pointer-events-none fixed top-0 left-0 opacity-0'
            : 'pointer-events-none fixed top-0 left-0 opacity-0'
        }
        style={{ width: CANVAS_SIZE, height: CANVAS_SIZE, willChange: 'transform, opacity' }}
      />

      {/* Crisp unfiltered ripple ring canvas for Verdict Orb interactions */}
      <canvas
        ref={rippleCanvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="pointer-events-none fixed top-0 left-0"
        style={{ width: CANVAS_SIZE, height: CANVAS_SIZE, willChange: 'transform' }}
      />

      {/* 28px translucent halo with liquid spring & morphing snap */}
      <div
        ref={haloRef}
        className="pointer-events-none fixed top-0 left-0 opacity-0"
        style={{
          width: HALO_BASE_SIZE,
          height: HALO_BASE_SIZE,
          borderRadius: 9999,
          border: '1.5px solid color-mix(in oklab, var(--brand-text) 58%, transparent)',
          background:
            'radial-gradient(circle at 32% 30%, rgba(255, 255, 255, 0.22), color-mix(in oklab, var(--brand-b) 12%, transparent) 68%)',
          boxShadow:
            '0 0 18px -4px color-mix(in oklab, var(--brand-b) 35%, transparent)',
          willChange: 'transform, width, height, border-radius, opacity',
        }}
      />
    </div>
  );
}
