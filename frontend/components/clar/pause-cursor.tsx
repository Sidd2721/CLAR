'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/contexts/SessionContext';
import { useSupportsGoo } from './liquid-goo';

const CIRCUMFERENCE = 2 * Math.PI * 10;

export function PauseCursor() {
  const { cursorMode } = useSession();
  const supportsGoo = useSupportsGoo();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const trailARef = useRef<HTMLSpanElement | null>(null);
  const trailBRef = useRef<HTMLSpanElement | null>(null);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const arcRef = useRef<SVGCircleElement | null>(null);
  const [active, setActive] = useState(false);
  const [downgraded, setDowngraded] = useState(false);

  const effectiveMode =
    cursorMode === 'liquid' && downgraded ? 'ring' : cursorMode;

  useEffect(() => {
    setDowngraded(false);
  }, [cursorMode]);

  useEffect(() => {
    if (cursorMode === 'off' || typeof window === 'undefined') {
      setActive(false);
      return;
    }

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const forcedColors = window.matchMedia('(forced-colors: active)').matches;

    if (!finePointer || reducedMotion || forcedColors) {
      setActive(false);
      return;
    }

    setActive(true);

    let rafId: number | null = null;
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let trailX = -100;
    let trailY = -100;
    let visible = false;
    let scale = 1;
    let targetScale = 1;
    let dwellStart: number | null = null;
    let inPauseZone = false;

    // Sustained FPS guard for Liquid mode (< 50 fps triggers clean fallback to Ring)
    let frameTimes: number[] = [];
    let lastFrameNow = 0;

    const tick = (now: number) => {
      if (effectiveMode === 'liquid') {
        if (lastFrameNow > 0) {
          const dt = now - lastFrameNow;
          if (dt > 0 && dt < 250) {
            frameTimes.push(dt);
            if (frameTimes.length >= 24) {
              const avgDt =
                frameTimes.reduce((sum, v) => sum + v, 0) / frameTimes.length;
              const fps = 1000 / avgDt;
              if (fps < 50) {
                setDowngraded(true);
              }
              frameTimes = [];
            }
          }
        }
        lastFrameNow = now;
      } else {
        lastFrameNow = 0;
        frameTimes = [];
      }

      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.2;
      currentY += dy * 0.2;
      trailX += (currentX - trailX) * 0.12;
      trailY += (currentY - trailY) * 0.12;
      scale += (targetScale - scale) * 0.25;

      if (wrapperRef.current) {
        wrapperRef.current.style.opacity = visible ? '0.84' : '0';
        wrapperRef.current.style.transform = `translate3d(${currentX - 12}px, ${currentY - 12}px, 0) scale(${scale.toFixed(3)})`;
      }

      if (trailARef.current && trailBRef.current) {
        const offsetX = Math.max(-18, Math.min(18, trailX - currentX));
        const offsetY = Math.max(-18, Math.min(18, trailY - currentY));
        trailARef.current.style.transform = `translate3d(${(offsetX * 0.55).toFixed(2)}px, ${(offsetY * 0.55).toFixed(2)}px, 0)`;
        trailBRef.current.style.transform = `translate3d(${(offsetX * 1.1).toFixed(2)}px, ${(offsetY * 1.1).toFixed(2)}px, 0)`;
      }

      if (arcRef.current) {
        if (inPauseZone && visible) {
          if (dwellStart === null) dwellStart = now;
          const progress = Math.min(1, (now - dwellStart) / 1200);
          arcRef.current.style.strokeDashoffset = String(
            CIRCUMFERENCE * (1 - progress)
          );
          arcRef.current.style.opacity = '0.9';
        } else {
          dwellStart = null;
          arcRef.current.style.strokeDashoffset = String(CIRCUMFERENCE);
          arcRef.current.style.opacity = '0';
        }
      }

      const settled =
        Math.abs(dx) < 0.2 &&
        Math.abs(dy) < 0.2 &&
        Math.abs(trailX - currentX) < 0.2 &&
        Math.abs(trailY - currentY) < 0.2 &&
        Math.abs(targetScale - scale) < 0.01 &&
        !inPauseZone;

      if (!settled && visible) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastFrameNow = 0;
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (currentX < -50) {
        currentX = targetX;
        currentY = targetY;
        trailX = targetX;
        trailY = targetY;
      }

      const target = e.target as HTMLElement | null;
      const hideZone = target?.closest(
        'input, textarea, select, [data-cursor="none"], [data-cursor="scrub"]'
      );
      visible = !hideZone;

      const clickable = target?.closest(
        'a[href], button:not(:disabled), [role="button"], [role="radio"], [role="switch"]'
      );
      targetScale = clickable ? 1.4 : 1;

      const pauseZone = target?.closest('[data-pause-zone]');
      const nextPause = Boolean(pauseZone);
      if (!nextPause) {
        dwellStart = null;
      }
      inPauseZone = nextPause;

      scheduleTick();
    };

    const handleLeave = () => {
      visible = false;
      inPauseZone = false;
      dwellStart = null;
      lastFrameNow = 0;
      if (wrapperRef.current) {
        wrapperRef.current.style.opacity = '0';
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [cursorMode, effectiveMode]);

  if (!active) return null;

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      data-cursor-mode={cursorMode}
      data-cursor-effective={effectiveMode}
      className="pointer-events-none fixed top-0 left-0 z-50 h-6 w-6 opacity-0 transition-opacity duration-150"
      style={{ willChange: 'transform, opacity' }}
    >
      {effectiveMode === 'liquid' && (
        <div
          className={
            supportsGoo
              ? 'clar-goo-layer absolute inset-0 pointer-events-none'
              : 'absolute inset-0 pointer-events-none'
          }
        >
          <span
            ref={trailARef}
            className="absolute left-1.5 top-1.5 h-3 w-3 rounded-full bg-[var(--brand)]/75"
          />
          <span
            ref={trailBRef}
            className="absolute left-2 top-2 h-2 w-2 rounded-full bg-[var(--teal)]/75"
          />
        </div>
      )}

      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle
          ref={ringRef}
          cx="12"
          cy="12"
          r="10"
          stroke="var(--clarity)"
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />
        <circle
          ref={arcRef}
          cx="12"
          cy="12"
          r="10"
          stroke="var(--clarity)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE}
          transform="rotate(-90 12 12)"
          style={{ opacity: 0 }}
        />
      </svg>
    </div>
  );
}
