'use client';

import { useEffect, useId, useRef } from 'react';
import { Coins } from 'lucide-react';
import { useFxConfig } from '@/lib/motion';
import { createCachedRectTracker } from '@/lib/scheduler';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Shared tier-aware 3D tilt hook (max <= 6 deg, cached rect, zero private rAF).
 * Allowed ONLY on: decision-card (verdict card), gold-coin, and featured stat-tile.
 */
export function useLiquidTilt<T extends HTMLElement>(enabled = true, maxDeg = 6) {
  const ref = useRef<T | null>(null);
  const { isFull } = useFxConfig();
  const clampedMax = Math.min(6, Math.max(0, maxDeg));

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const reset = () => {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--gx', '50%');
      el.style.setProperty('--gy', '20%');
    };

    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || !isFull || !finePointer || reduced || clampedMax === 0) {
      reset();
      return;
    }

    const tracker = createCachedRectTracker();
    tracker.observe(el);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const r = tracker.getRect(el);
      if (!r || r.width <= 0 || r.height <= 0) return;
      const px = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
      const py = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
      el.style.setProperty('--rx', `${(-py * clampedMax).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(px * clampedMax).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${((px + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${((py + 0.5) * 100).toFixed(1)}%`);
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', reset, { passive: true });
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', reset);
      tracker.disconnect();
      reset();
    };
  }, [enabled, isFull, clampedMax]);

  return ref;
}

export interface GoldCoinProps {
  /** Grams of 24K gold equivalent (strictly used only for gold equivalent). */
  grams?: number | null;
  inrPerGram?: number | null;
  size?: 'sm' | 'md' | 'lg';
  /** Enables <= 6deg 3D specular tilt in Full effects tier. */
  tilt?: boolean;
  /** Shows separated icon + label beside the coin so it never relies on hue alone. */
  showLabel?: boolean;
  className?: string;
}

const COIN_SIZE = {
  sm: 52,
  md: 68,
  lg: 88,
} as const;

export function GoldCoin({
  grams,
  inrPerGram,
  size = 'md',
  tilt = true,
  showLabel = true,
  className,
}: GoldCoinProps) {
  const uid = useId().replace(/:/g, '');
  const sheenId = `clar-gold-sheen-${uid}`;
  const rimId = `clar-gold-rim-${uid}`;
  const edgeId = `clar-gold-edge-${uid}`;

  const tiltRef = useLiquidTilt<HTMLDivElement>(tilt, 6);
  const px = COIN_SIZE[size];
  const hasGrams = typeof grams === 'number' && Number.isFinite(grams) && grams > 0;
  const formattedGrams = hasGrams ? `${grams.toFixed(3)} g` : 'Gold benchmark';

  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      <div
        ref={tiltRef}
        role="img"
        aria-label={
          hasGrams
            ? `24K gold equivalent: ${grams.toFixed(3)} grams`
            : '24K gold equivalent coin'
        }
        className={cn(
          'relative shrink-0 rounded-full select-none',
          tilt && 'tilt'
        )}
        style={{ width: px, height: px }}
      >
        <svg
          viewBox="0 0 80 80"
          width={px}
          height={px}
          aria-hidden="true"
          className="block overflow-visible drop-shadow-[0_8px_16px_rgba(180,126,20,0.28)]"
        >
          <defs>
            <radialGradient id={sheenId} cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#FFF6D1" />
              <stop offset="32%" stopColor="#F2C14E" />
              <stop offset="72%" stopColor="#D69A24" />
              <stop offset="100%" stopColor="#9C6910" />
            </radialGradient>
            <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF9E2" />
              <stop offset="50%" stopColor="#F2C14E" />
              <stop offset="100%" stopColor="#8F5D0B" />
            </linearGradient>
            <linearGradient id={edgeId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C58B1B" />
              <stop offset="100%" stopColor="#7A4D08" />
            </linearGradient>
          </defs>

          {/* 3D thickness edge offset */}
          <circle cx="40" cy="43.5" r="35" fill={`url(#${edgeId})`} />

          {/* Coin face */}
          <circle
            cx="40"
            cy="39"
            r="35"
            fill={`url(#${sheenId})`}
            stroke={`url(#${rimId})`}
            strokeWidth="2.5"
          />

          {/* Milled inner ring */}
          <circle
            cx="40"
            cy="39"
            r="28.5"
            fill="none"
            stroke="#FFF4CC"
            strokeOpacity="0.65"
            strokeWidth="1"
            strokeDasharray="2.5 2"
          />

          {/* Specular diagonal gleam */}
          <ellipse
            cx="30"
            cy="27"
            rx="15"
            ry="6.5"
            transform="rotate(-26 30 27)"
            fill="#FFFFFF"
            fillOpacity="0.38"
          />

          {/* Stamped 24K / ₹ emblem */}
          <text
            x="40"
            y="43.5"
            textAnchor="middle"
            fill="#5C3A05"
            fillOpacity="0.88"
            fontSize="17"
            fontWeight="700"
            fontFamily="var(--font-num, system-ui, sans-serif)"
          >
            ₹
          </text>
          <text
            x="40"
            y="56"
            textAnchor="middle"
            fill="#694307"
            fillOpacity="0.78"
            fontSize="7"
            fontWeight="700"
            letterSpacing="0.8"
          >
            24K
          </text>
        </svg>
      </div>

      {showLabel && (
        <div className="min-w-0 space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2">
            <Coins className="h-3.5 w-3.5 shrink-0 text-[var(--gold-text)]" aria-hidden="true" />
            <span>24K gold equivalent</span>
          </div>
          <p className="font-display text-lg font-bold text-ink clar-num tabular-nums leading-tight">
            {formattedGrams}
          </p>
          {typeof inrPerGram === 'number' && Number.isFinite(inrPerGram) && inrPerGram > 0 && (
            <p className="text-[11px] text-ink-3 clar-num tabular-nums">
              at {formatINR(inrPerGram)}/g
            </p>
          )}
        </div>
      )}
    </div>
  );
}
