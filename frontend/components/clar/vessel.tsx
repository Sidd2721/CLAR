'use client';

import { useId } from 'react';
import { motion } from 'motion/react';
import { useFxConfig } from '@/lib/motion';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

export type VesselHue = 'brand' | 'allow' | 'warn' | 'reflect' | 'teal';

export interface VesselProps {
  /** Primary fill percentage (0-100). */
  level: number;
  /** Optional projected/ghost percentage (0-100) showing post-purchase goal impact. */
  ghostLevel?: number;
  /** Backwards-compatible hue prop; Goal Vessel always renders brand gradient per Spec 6.6. */
  hue?: VesselHue;
  /** Accessible label and optional visible caption. */
  label: string;
  /** Optional center readout text (e.g. "72%" or "33%"). */
  valueText?: string;
  /** Optional exact saved/target amounts for richer screen-reader summary. */
  savedAmount?: number;
  targetAmount?: number;
  /** Visual size preset. */
  size?: 'sm' | 'md' | 'lg';
  /** Render the label beneath the vessel. */
  showLabel?: boolean;
  /** Disable wave animation (also pauses automatically under fx off / reduced-motion). */
  animate?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { width: 88, height: 112 },
  md: { width: 124, height: 158 },
  lg: { width: 156, height: 196 },
} as const;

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
  label,
  valueText,
  savedAmount,
  targetAmount,
  size = 'md',
  showLabel = true,
  animate = true,
  className,
}: VesselProps) {
  const uid = useId().replace(/:/g, '');
  const clipId = `vessel-clip-${uid}`;
  const gradId = `vessel-grad-${uid}`;
  const glassId = `vessel-glass-${uid}`;
  const hatchId = `vessel-hatch-${uid}`;

  const { isOff, transition } = useFxConfig();
  const shouldAnimate = animate && !isOff;

  const safeLevel = clampPct(level);
  const hasGhost = typeof ghostLevel === 'number' && Number.isFinite(ghostLevel);
  const safeGhost = hasGhost ? clampPct(ghostLevel) : safeLevel;

  // Inner vessel box: x=10..90 (w=80), y=10..118 (h=108)
  const topY = 10;
  const innerH = 108;
  const bottomY = topY + innerH;

  const solidLevel = hasGhost ? Math.min(safeLevel, safeGhost) : safeLevel;
  const upperGhostLevel = hasGhost ? Math.max(safeLevel, safeGhost) : safeLevel;

  const surfaceY = bottomY - (solidLevel / 100) * innerH;
  const ghostY = bottomY - (upperGhostLevel / 100) * innerH;
  const ghostHeight = Math.max(0, surfaceY - ghostY);

  const dims = SIZE_MAP[size];

  const amountPart =
    typeof savedAmount === 'number' &&
    Number.isFinite(savedAmount) &&
    typeof targetAmount === 'number' &&
    Number.isFinite(targetAmount) &&
    targetAmount > 0
      ? `${formatINR(savedAmount)} of ${formatINR(targetAmount)}, `
      : '';

  const ariaSummary = hasGhost
    ? `${label}: ${amountPart}${Math.round(safeLevel)}% (projected ${Math.round(safeGhost)}% after purchase)`
    : `${label}: ${amountPart}${Math.round(safeLevel)}%`;

  return (
    <figure className={cn('inline-flex flex-col items-center gap-2 shrink-0', className)}>
      <div
        role="img"
        aria-label={ariaSummary}
        className="clar-vessel relative select-none"
        data-animate={shouldAnimate ? 'true' : 'false'}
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
            {/* Brand gradient ONLY (never verdict colours per Spec 6.6) */}
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-c)" stopOpacity="0.90" />
              <stop offset="52%" stopColor="var(--brand-b)" stopOpacity="0.94" />
              <stop offset="100%" stopColor="var(--brand-a)" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id={glassId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.16" />
            </linearGradient>
            {/* Soft hatched zone for post-purchase goal impact */}
            <pattern
              id={hatchId}
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(42)"
            >
              <rect width="7" height="7" fill="var(--brand-b)" fillOpacity="0.12" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="7"
                stroke="var(--brand-text)"
                strokeOpacity="0.48"
                strokeWidth="1.6"
              />
            </pattern>
          </defs>

          {/* Outer glass capsule body */}
          <rect
            x="9"
            y="9"
            width="82"
            height="110"
            rx="23"
            fill="var(--sunken)"
            fillOpacity="0.72"
            stroke="var(--control-border)"
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />

          {/* Liquid fill, hatched ghost zone & waves clipped inside capsule */}
          <g clipPath={`url(#${clipId})`}>
            {hasGhost && ghostHeight > 0.5 && (
              <g>
                <rect
                  x="10"
                  y={ghostY}
                  width="80"
                  height={ghostHeight}
                  fill={`url(#${hatchId})`}
                />
                <line
                  x1="12"
                  y1={ghostY}
                  x2="88"
                  y2={ghostY}
                  stroke="var(--brand-text)"
                  strokeOpacity="0.72"
                  strokeWidth="1.4"
                  strokeDasharray="3 3"
                />
              </g>
            )}

            {/* Back wave */}
            {solidLevel > 0 && (
              <motion.g
                className="clar-vessel-wave-b"
                initial={false}
                animate={{ y: surfaceY }}
                transition={shouldAnimate ? transition('liquid') : { duration: 0 }}
              >
                <path
                  d="M -60 0 Q -40 -5 -20 0 T 20 0 T 60 0 T 100 0 T 140 0 T 180 0 V 130 H -60 Z"
                  fill="var(--brand-b)"
                  fillOpacity="0.44"
                />
              </motion.g>
            )}

            {/* Front wave */}
            {solidLevel > 0 && (
              <motion.g
                className="clar-vessel-wave-a"
                initial={false}
                animate={{ y: surfaceY }}
                transition={shouldAnimate ? transition('liquid') : { duration: 0 }}
              >
                <path
                  d="M -60 0 Q -40 4 -20 0 T 20 0 T 60 0 T 100 0 T 140 0 T 180 0 V 130 H -60 Z"
                  fill={`url(#${gradId})`}
                />
                <path
                  d="M -60 0 Q -40 4 -20 0 T 20 0 T 60 0 T 100 0 T 140 0 T 180 0"
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.65"
                  strokeWidth="1.4"
                />
              </motion.g>
            )}

            {/* Rising bubbles (inside solid liquid only) */}
            {shouldAnimate &&
              solidLevel > 12 &&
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
            strokeOpacity="0.34"
            strokeWidth="1"
          />
        </svg>

        {valueText && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <span className="rounded-full bg-[var(--panel)]/90 border border-[var(--hairline)] px-2.5 py-0.5 font-display text-xs font-bold text-ink clar-num tabular-nums shadow-xs">
              {valueText}
            </span>
          </div>
        )}
      </div>

      {showLabel && (
        <figcaption className="text-xs font-medium text-ink-2 text-center clar-num tabular-nums">
          {label}
        </figcaption>
      )}
    </figure>
  );
}
