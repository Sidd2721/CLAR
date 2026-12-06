'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/contexts/SessionContext';

const CIRCUMFERENCE = 2 * Math.PI * 10;

export function PauseCursor() {
  const { cursorEnabled } = useSession();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const arcRef = useRef<SVGCircleElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!cursorEnabled || typeof window === 'undefined') {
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
    let visible = false;
    let scale = 1;
    let targetScale = 1;
    let dwellStart: number | null = null;
    let inPauseZone = false;

    const tick = (now: number) => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.2;
      currentY += dy * 0.2;
      scale += (targetScale - scale) * 0.25;

      if (wrapperRef.current) {
        wrapperRef.current.style.opacity = visible ? '0.78' : '0';
        wrapperRef.current.style.transform = `translate3d(${currentX - 12}px, ${currentY - 12}px, 0) scale(${scale.toFixed(3)})`;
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
        Math.abs(targetScale - scale) < 0.01 &&
        !inPauseZone;

      if (!settled && visible) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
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
      }

      const target = e.target as HTMLElement | null;
      const hideZone = target?.closest(
        'input, textarea, select, [data-cursor="none"], [data-cursor="scrub"]'
      );
      visible = !hideZone;

      const clickable = target?.closest(
        'a[href], button:not(:disabled), [role="button"], [role="radio"], [role="switch"]'
      );
      targetScale = clickable ? 1.5 : 1;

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
  }, [cursorEnabled]);

  if (!active) return null;

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 h-6 w-6 opacity-0 transition-opacity duration-150"
      style={{ willChange: 'transform, opacity' }}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle
          ref={ringRef}
          cx="12"
          cy="12"
          r="10"
          stroke="var(--clarity)"
          strokeWidth="1.5"
          strokeOpacity="0.6"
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
