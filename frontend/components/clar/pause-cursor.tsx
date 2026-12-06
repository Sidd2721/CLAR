'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/contexts/SessionContext';

export function PauseCursor() {
  const { cursorEnabled } = useSession();
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!cursorEnabled || typeof window === 'undefined') {
      setActive(false);
      return;
    }

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) {
      setActive(false);
      return;
    }

    setActive(true);

    let rafId: number | null = null;
    let targetX = -100;
    let targetY = -100;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          if (ringRef.current) {
            ringRef.current.style.opacity = '0.55';
            ringRef.current.style.transform = `translate3d(${targetX - 14}px, ${targetY - 14}px, 0)`;
          }
        });
      }
    };

    const handleLeave = () => {
      if (ringRef.current) {
        ringRef.current.style.opacity = '0';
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
      ref={ringRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 h-7 w-7 rounded-full border-[1.5px] border-[var(--clarity)] opacity-0 transition-opacity duration-150"
      style={{ willChange: 'transform, opacity' }}
    />
  );
}
