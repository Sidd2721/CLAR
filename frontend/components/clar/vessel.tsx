'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';

export type VesselHue = 'brand' | 'allow' | 'warn' | 'reflect' | 'teal';

export interface VesselProps {
  /** Primary fill percentage (0-100). */
  level: number;
  /** Optional projected/ghost percentage (0-100) showing budget drain or goal boost. */
  ghostLevel?: number;
  /** Semantic hue token. */
  hue?: VesselHue;
  /** Accessible label and optional visible caption. */
  label: string;
  /** Optional center readout text (e.g. "72%" or "10 hrs"). */
  valueText?: string;
  /** Visual size preset. */
  size?: 'sm' | 'md' | 'lg';
  /** Render the label beneath the vessel. */
  showLabel?: boolean;
  /** Disable wave animation (also pauses automatically under prefers-reduced-motion). */
  animate?: boolean;
  className?: string;
}

const HUE_STOPS: Record<VesselHue, { top: string; bottom: string; rim: string; ghost: string }> = {
  brand: {
    top: 'var(--liquid-b)',
    bottom: 'var(--brand)',
    rim: 'var(--brand-text)',
    ghost: 'var(--warn-solid)',
  },
  teal: {
    top: 'var(--sky)',
    bottom: 'var(--teal)',
    rim: 'var(--teal-text)',
    ghost: 'var(--brand)',
  },
  allow: {
    top: 'color-mix(in srgb, var(--allow-solid) 75%, #ffffff)',
    bottom: 'var(--allow-solid)',
    rim: 'var(--allow)',
    ghost: 'var(--teal)',
  },
  warn: {
    top: 'color-mix(in srgb, var(--warn-solid) 75%, #ffffff)',
    bottom: 'var(--warn-solid)',
    rim: 'var(--warn)',
    ghost: 'var(--reflect-solid)',
  },
  reflect: {
    top: 'color-mix(in srgb, var(--reflect-solid) 75%, #ffffff)',
    bottom: 'var(--reflect-solid)',
    rim: 'var(--reflect)',
    ghost: 'var(--warn-solid)',
  },
};

const SIZE_MAP = {
  sm: { width: 88, height: 112 },
  md: { width: 124, height: 158 },
  lg: { width: 156, height: 196 },
} as const;

// 5 calm rising bubbles (<= 6 bubbles per L1 spec)
const BUBBLES = [
  { cx: 34, r: 2.3, dur: '4.4s', delay: '0s' },
  { cx: 52, r: 1.7, dur: '5.3s', delay: '0.9s' },
  { cx: 70, r: 2.6, dur: '4.9s', delay: '1.7s' },
  { cx: 43, r: 1.5, dur: '5.8s', delay: '2.4s' },
  { cx: 61, r: 2.0, dur: '4.6s', delay: '3.1s' },
] as const;

function clampPct(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

export function Vessel({
  level,
  ghostLevel,
  hue = 'brand',
  label,
  valueText,
  size = 'md',
  showLabel = true,
  animate = true,
  className,
}: VesselProps) {
  const uid = useId().replace(/:/g, '');
  const clipId = `vessel-clip-${uid}`;
  const gradId = `vessel-grad-${uid}`;
  const glassId = `vessel-glass-${uid}`;

  const safeLevel = clampPct(level);
  const hasGhost = typeof ghostLevel === 'number' && Number.isFinite(ghostLevel);
  const safeGhost = hasGhost ? clampPct(ghostLevel) : safeLevel;

  // Inner vessel box: x=10..90 (w=80), y=10..118 (h=108)
  const topY = 10;
  const innerH = 108;
  const bottomY = topY + innerH;

  // When ghostLevel < level (drain), primary liquid fills up to ghostLevel, ghost band shows [ghostLevel..level].
  // When ghostLevel > level (boost), primary liquid fills up to level, ghost band shows [level..ghostLevel].
  const solidLevel = hasGhost ? Math.min(safeLevel, safeGhost) : safeLevel;
  const upperGhostLevel = hasGhost ? Math.max(safeLevel, safeGhost) : safeLevel;

  const surfaceY = bottomY - (solidLevel / 100) * innerH;
  const ghostY = bottomY - (upperGhostLevel / 100) * innerH;
  const ghostHeight = Math.max(0, surfaceY - ghostY);

  const dims = SIZE_MAP[size];
  const palette = HUE_STOPS[hue];
  const ariaSummary = hasGhost
    ? `${label}: ${Math.round(safeLevel)}% (projected ${Math.round(safeGhost)}%)`
    : `${label}: ${Math.round(safeLevel)}%`;

  return (
    <figure className={cn('inline-flex flex-col items-center gap-2', className)}>
      <div
        role="img"
        aria-label={ariaSummary}
        className="clar-vessel relative select-none"
        data-animate={animate ? 'true' : 'false'}
        style={{ width: dims.width, height: dims.height }}
      >
        <svg
          viewBox="0 0 100 128"
          width={dims.width}
          height={dims.height}
          className="block overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="10" y="10" width="80" height="108" rx="22" />
            </clipPath>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.top} stopOpacity="0.92" />
              <stop offset="100%" stopColor={palette.bottom} stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id={glassId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.16" />
            </linearGradient>
          </defs>

          {/* Outer glass body */}
          <rect
            x="9"
            y="9"
            width="82"
            height="110"
            rx="23"
            fill="var(--sunken)"
            fillOpacity="0.72"
            stroke="var(--control-border)"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />

          {/* Liquid fill & waves clipped inside vessel */}
          <g clipPath={`url(#${clipId})`}>
            {/* Optional ghost / delta region */}
            {hasGhost && ghostHeight > 0.5 && (
              <g>
                <rect
                  x="10"
                  y={ghostY}
                  width="80"
                  height={ghostHeight}
                  fill={palette.ghost}
                  fillOpacity="0.22"
                />
                <line
                  x1="12"
                  y1={ghostY}
                  x2="88"
                  y2={ghostY}
                  stroke={palette.ghost}
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              </g>
            )}

            {/* Back wave (slower, translucent) */}
            {solidLevel > 0 && (
              <g
                className="clar-vessel-wave-b"
                style={{ transform: `translateY(${surfaceY}px)` }}
              >
                <path
                  d="M -60 0 Q -40 -5 -20 0 T 20 0 T 60 0 T 100 0 T 140 0 T 180 0 V 130 H -60 Z"
                  fill={palette.top}
                  fillOpacity="0.48"
                />
              </g>
            )}

            {/* Front wave (primary gradient) */}
            {solidLevel > 0 && (
              <g
                className="clar-vessel-wave-a"
                style={{ transform: `translateY(${surfaceY}px)` }}
              >
                <path
                  d="M -60 0 Q -40 4 -20 0 T 20 0 T 60 0 T 100 0 T 140 0 T 180 0 V 130 H -60 Z"
                  fill={`url(#${gradId})`}
                />
                {/* Meniscus bright edge */}
                <path
                  d="M -60 0 Q -40 4 -20 0 T 20 0 T 60 0 T 100 0 T 140 0 T 180 0"
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.65"
                  strokeWidth="1.4"
                />
              </g>
            )}

            {/* Rising bubbles (<= 6, inside solid liquid only) */}
            {solidLevel > 12 &&
              BUBBLES.map((b, idx) => (
                <circle
                  key={idx}
                  cx={b.cx}
                  cy={bottomY - 6}
                  r={b.r}
                  fill="#ffffff"
                  fillOpacity="0.45"
                  className="clar-vessel-bubble"
                  style={{
                    animationDuration: b.dur,
                    animationDelay: b.delay,
                  }}
                />
              ))}

            {/* Left glass specular highlight */}
            <rect
              x="14"
              y="14"
              width="7"
              height="96"
              rx="3.5"
              fill="#ffffff"
              fillOpacity="0.28"
            />
          </g>

          {/* Top glass sheen rim */}
          <rect
            x="9.5"
            y="9.5"
            width="81"
            height="109"
            rx="22.5"
            fill={`url(#${glassId})`}
            fillOpacity="0.32"
            stroke="#ffffff"
            strokeOpacity="0.32"
            strokeWidth="1"
          />
        </svg>

        {valueText && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <span className="rounded-full bg-[var(--panel)]/85 border border-[var(--hairline)] px-2.5 py-0.5 font-display text-xs font-bold text-ink tabular-nums shadow-xs">
              {valueText}
            </span>
          </div>
        )}
      </div>

      {showLabel && (
        <figcaption className="text-xs font-medium text-ink-2 text-center tabular-nums">
          {label}
        </figcaption>
      )}
    </figure>
  );
}
