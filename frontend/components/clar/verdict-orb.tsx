'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, PauseCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { useFxConfig } from '@/lib/motion';
import {
  createCachedRectTracker,
  subscribe,
  subscribePointer,
} from '@/lib/scheduler';
import type { Decision } from '@/lib/api/client';
import { cn } from '@/lib/utils';
import { useSupportsGoo } from './liquid-goo';

const ICON = {
  ALLOW: CheckCircle2,
  WARN: AlertTriangle,
  REFLECT: PauseCircle,
} as const;

const VERDICT_COPY: Record<
  Decision,
  {
    label: string;
    tierAria: string;
    levelPct: number;
    periodSec: number;
    amplitude: number;
    colorToken: string;
    solidToken: string;
    tintToken: string;
    borderToken: string;
  }
> = {
  ALLOW: {
    label: 'Looks fine',
    tierAria: 'calm low liquid level',
    levelPct: 40,
    periodSec: 6,
    amplitude: 3.4,
    colorToken: 'var(--verdict-allow)',
    solidToken: 'var(--verdict-allow-solid)',
    tintToken: 'var(--verdict-allow-tint)',
    borderToken: 'var(--verdict-allow-line)',
  },
  WARN: {
    label: 'Think twice',
    tierAria: 'moderate liquid level',
    levelPct: 62,
    periodSec: 8,
    amplitude: 4.4,
    colorToken: 'var(--verdict-warn)',
    solidToken: 'var(--verdict-warn-solid)',
    tintToken: 'var(--verdict-warn-tint)',
    borderToken: 'var(--verdict-warn-line)',
  },
  REFLECT: {
    label: 'Pause and reconsider',
    tierAria: 'elevated calm liquid level',
    levelPct: 80,
    periodSec: 10,
    amplitude: 5.2,
    colorToken: 'var(--verdict-reflect)',
    solidToken: 'var(--verdict-reflect-solid)',
    tintToken: 'var(--verdict-reflect-tint)',
    borderToken: 'var(--verdict-reflect-line)',
  },
};

const SIZE_PX = {
  sm: 88,
  md: 112,
  lg: 136,
} as const;

const ICON_PX = {
  sm: 26,
  md: 32,
  lg: 38,
} as const;

const DROPLETS = [
  { cx: 34, r: 3.2, speed: 1.0, phase: 0.1 },
  { cx: 52, r: 2.5, speed: 0.82, phase: 0.48 },
  { cx: 66, r: 3.0, speed: 0.92, phase: 0.76 },
] as const;

function buildWavePath(
  surfaceY: number,
  phaseRad: number,
  amplitude: number,
  wavelength = 48
): string {
  const points: string[] = [];
  const startX = -10;
  const endX = 110;
  const step = 6;
  for (let x = startX; x <= endX; x += step) {
    const theta = (x / wavelength) * Math.PI * 2 + phaseRad;
    const y = surfaceY + Math.sin(theta) * amplitude;
    points.push(`${x === startX ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(2)}`);
  }
  return `${points.join(' ')} L 110 110 L -10 110 Z`;
}

export interface VerdictOrbProps {
  verdict: Decision;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function VerdictOrb({
  verdict,
  size = 'md',
  showLabel = true,
  className,
}: VerdictOrbProps) {
  const uid = useId().replace(/:/g, '');
  const clipId = `verdict-orb-clip-${uid}`;
  const gradFrontId = `verdict-orb-front-${uid}`;
  const gradBackId = `verdict-orb-back-${uid}`;
  const rimGradId = `verdict-orb-rim-${uid}`;

  const { fx, isFull, isLite, isOff } = useFxConfig();
  const supportsGoo = useSupportsGoo();

  const orbRef = useRef<HTMLDivElement | null>(null);
  const frontPathRef = useRef<SVGPathElement | null>(null);
  const backPathRef = useRef<SVGPathElement | null>(null);
  const meniscusRef = useRef<SVGPathElement | null>(null);
  const dropletsRef = useRef<Array<SVGCircleElement | null>>([]);
  const [isVisible, setIsVisible] = useState(true);
  const [rippleKey, setRippleKey] = useState(0);

  const meta = VERDICT_COPY[verdict] ?? VERDICT_COPY.WARN;
  const Icon = ICON[verdict] ?? AlertTriangle;
  const px = SIZE_PX[size];
  const targetSurfaceY = 100 - meta.levelPct;

  useEffect(() => {
    setRippleKey((k) => k + 1);
  }, [verdict]);

  // Pause Lite CSS wave animations when off-screen (Spec 6.5)
  useEffect(() => {
    const el = orbRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Full tier: single shared scheduler drives entrance pour, dual phase-shifted waves,
  // rising droplets, and pointer proximity tilt without private rAF or layout reads in ticks.
  useEffect(() => {
    const el = orbRef.current;
    if (!el) return;

    const resetTilt = () => {
      el.style.setProperty('--orb-rx', '0deg');
      el.style.setProperty('--orb-ry', '0deg');
    };

    if (!isFull || !isVisible) {
      resetTilt();
      // Ensure SVG paths sit cleanly at target level for Lite/Off
      if (frontPathRef.current) {
        frontPathRef.current.setAttribute(
          'd',
          buildWavePath(targetSurfaceY, 0, isOff ? 0 : meta.amplitude)
        );
      }
      if (backPathRef.current) {
        backPathRef.current.setAttribute(
          'd',
          buildWavePath(targetSurfaceY + 1.5, Math.PI * 0.85, isOff ? 0 : meta.amplitude * 0.85)
        );
      }
      return;
    }

    const rectTracker = createCachedRectTracker();
    rectTracker.observe(el);

    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let tiltX = 0;
    let tiltY = 0;
    let currentLevel = 0;
    let velocityLevel = 0;
    const startTime = performance.now();

    const unsubPointer = subscribePointer((ptr) => {
      if (!ptr.active || ptr.pointerType !== 'mouse') {
        pointerTargetX = 0;
        pointerTargetY = 0;
        return;
      }
      const rect = rectTracker.getRect(el);
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = ptr.x - cx;
      const dy = ptr.y - cy;
      const dist = Math.hypot(dx, dy);
      const radius = Math.max(rect.width * 2.2, 220);
      if (dist > radius) {
        pointerTargetX = 0;
        pointerTargetY = 0;
        return;
      }
      const falloff = 1 - dist / radius;
      const nx = Math.max(-1, Math.min(1, dx / (rect.width * 1.1)));
      const ny = Math.max(-1, Math.min(1, dy / (rect.height * 1.1)));
      pointerTargetX = -ny * 5.5 * falloff;
      pointerTargetY = nx * 5.5 * falloff;
    });

    const unsubFrame = subscribe((now, dt) => {
      const clampedDt = Math.min(0.05, Math.max(0.001, dt / 1000));

      // Spring pour toward target verdict level (stiffness 170, damping 18, mass 1.1)
      const force = (meta.levelPct - currentLevel) * 155;
      velocityLevel = (velocityLevel + force * clampedDt) * Math.exp(-15 * clampedDt);
      currentLevel += velocityLevel * clampedDt;
      const ySurface = 100 - Math.max(0, Math.min(92, currentLevel));

      // Pointer proximity tilt smoothing (<= 6 deg)
      tiltX += (pointerTargetX - tiltX) * Math.min(1, clampedDt * 10);
      tiltY += (pointerTargetY - tiltY) * Math.min(1, clampedDt * 10);
      el.style.setProperty('--orb-rx', `${tiltX.toFixed(2)}deg`);
      el.style.setProperty('--orb-ry', `${tiltY.toFixed(2)}deg`);

      const elapsedSec = (now - startTime) / 1000;
      const phaseFront = (elapsedSec / meta.periodSec) * Math.PI * 2;
      const phaseBack = -phaseFront * 0.78 + Math.PI * 0.9;
      const tiltShift = tiltY * 0.45;

      const dFront = buildWavePath(
        ySurface + tiltShift * 0.25,
        phaseFront,
        meta.amplitude
      );
      const dBack = buildWavePath(
        ySurface + 1.5 - tiltShift * 0.2,
        phaseBack,
        meta.amplitude * 0.85
      );

      frontPathRef.current?.setAttribute('d', dFront);
      backPathRef.current?.setAttribute('d', dBack);

      if (meniscusRef.current) {
        const meniscusOpen = dFront.replace(/ L 110 110 L -10 110 Z$/, '');
        meniscusRef.current.setAttribute('d', meniscusOpen);
      }

      // Rising droplets settling smoothly into the meniscus
      dropletsRef.current.forEach((circle, idx) => {
        if (!circle) return;
        const drop = DROPLETS[idx];
        const progress = ((elapsedSec * 0.34 * drop.speed + drop.phase) % 1);
        const startY = 92;
        const endY = Math.max(ySurface + 2, 18);
        const cy = startY - progress * Math.max(8, startY - endY);
        const alpha = progress < 0.15 ? progress / 0.15 : progress > 0.8 ? (1 - progress) / 0.2 : 1;
        circle.setAttribute('cy', cy.toFixed(2));
        circle.setAttribute('fill-opacity', (alpha * 0.65).toFixed(2));
      });
    });

    return () => {
      unsubFrame();
      unsubPointer();
      rectTracker.disconnect();
      resetTilt();
    };
  }, [isFull, isOff, isVisible, meta.amplitude, meta.levelPct, meta.periodSec, targetSurfaceY]);

  const liteAnimate = isLite && isVisible;
  const waveDurationA = `${meta.periodSec}s`;
  const waveDurationB = `${(meta.periodSec * 1.25).toFixed(1)}s`;

  return (
    <figure className={cn('inline-flex flex-col items-center gap-2 shrink-0', className)}>
      <div
        ref={orbRef}
        data-cursor="orb"
        data-verdict={verdict.toLowerCase()}
        data-fx-tier={fx}
        role="img"
        aria-label={`${meta.label} verdict indicator (${meta.tierAria}). Reasons are listed in text beside this vessel.`}
        className={cn(
          'relative rounded-full select-none grid place-items-center',
          'border border-[var(--control-border)]/70 forced-colors:border-2 forced-colors:border-[ButtonText]'
        )}
        style={{
          width: px,
          height: px,
          transform: isFull
            ? 'perspective(700px) rotateX(var(--orb-rx, 0deg)) rotateY(var(--orb-ry, 0deg))'
            : undefined,
          background:
            'radial-gradient(circle at 32% 24%, rgba(255,255,255,0.32), color-mix(in oklab, var(--panel) 84%, transparent) 64%, color-mix(in oklab, var(--sunken) 94%, transparent) 100%)',
          boxShadow: [
            'inset 0 2px 5px rgba(255,255,255,0.45)',
            'inset 0 -10px 18px rgba(0,0,0,0.22)',
            `0 14px 32px -12px color-mix(in srgb, ${meta.solidToken} 48%, transparent)`,
          ].join(', '),
        }}
      >
        {/* One-shot entrance ripple ring */}
        {!isOff && (
          <motion.span
            key={rippleKey}
            aria-hidden="true"
            initial={{ scale: 0.84, opacity: 0.45 }}
            animate={{ scale: 1.22, opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 rounded-full border-2"
            style={{ borderColor: meta.solidToken }}
          />
        )}

        {/* Liquid body clipped to circular glass vessel */}
        <svg
          viewBox="0 0 100 100"
          width={px}
          height={px}
          aria-hidden="true"
          className="absolute inset-0 rounded-full overflow-hidden pointer-events-none"
        >
          <defs>
            <clipPath id={clipId}>
              <circle cx="50" cy="50" r="46" />
            </clipPath>
            <linearGradient id={gradFrontId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={meta.solidToken} stopOpacity="0.88" />
              <stop
                offset="100%"
                stopColor={`color-mix(in srgb, ${meta.solidToken} 72%, #000000)`}
                stopOpacity="0.96"
              />
            </linearGradient>
            <linearGradient id={gradBackId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={`color-mix(in srgb, ${meta.solidToken} 68%, #ffffff)`}
                stopOpacity="0.52"
              />
              <stop offset="100%" stopColor={meta.solidToken} stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id={rimGradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.24" />
            </linearGradient>
          </defs>

          <g clipPath={`url(#${clipId})`}>
            {/* Back phase-shifted wave */}
            <g
              className={liteAnimate ? 'clar-vessel-wave-b' : undefined}
              style={
                liteAnimate
                  ? { animationDuration: waveDurationB }
                  : undefined
              }
            >
              <path
                ref={backPathRef}
                d={
                  isLite
                    ? buildWavePath(targetSurfaceY + 1.5, Math.PI * 0.85, meta.amplitude * 0.85)
                    : buildWavePath(targetSurfaceY + 1.5, Math.PI * 0.85, isOff ? 0 : meta.amplitude * 0.85)
                }
                fill={`url(#${gradBackId})`}
              />
            </g>

            {/* Front wave */}
            <g
              className={liteAnimate ? 'clar-vessel-wave-a' : undefined}
              style={
                liteAnimate
                  ? { animationDuration: waveDurationA }
                  : undefined
              }
            >
              <path
                ref={frontPathRef}
                d={buildWavePath(targetSurfaceY, 0, isOff ? 0 : meta.amplitude)}
                fill={`url(#${gradFrontId})`}
              />
              <path
                ref={meniscusRef}
                d={buildWavePath(targetSurfaceY, 0, isOff ? 0 : meta.amplitude).replace(
                  / L 110 110 L -10 110 Z$/,
                  ''
                )}
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.62"
                strokeWidth="1.5"
              />
            </g>

            {/* Small rising droplets layer (ONLY this non-text layer receives #clar-goo-orb) */}
            {isFull && (
              <g className={supportsGoo ? 'clar-goo-orb' : undefined}>
                {DROPLETS.map((drop, idx) => (
                  <circle
                    key={drop.cx}
                    ref={(node) => {
                      dropletsRef.current[idx] = node;
                    }}
                    cx={drop.cx}
                    cy={86}
                    r={drop.r}
                    fill="#ffffff"
                    fillOpacity="0.55"
                  />
                ))}
              </g>
            )}

            {/* Glass specular highlight arc */}
            <ellipse
              cx="31"
              cy="26"
              rx="14"
              ry="7"
              transform="rotate(-28 31 26)"
              fill="#ffffff"
              fillOpacity="0.34"
            />
          </g>

          {/* Specular glass vessel rim */}
          <circle
            cx="50"
            cy="50"
            r="46.5"
            fill="none"
            stroke={`url(#${rimGradId})`}
            strokeWidth="1.6"
          />
        </svg>

        {/* Unfiltered crisp icon layer */}
        <span
          aria-hidden="true"
          className="relative z-10 inline-flex items-center justify-center rounded-full p-2 border shadow-sm backdrop-blur-xs"
          style={{
            backgroundColor: meta.tintToken,
            borderColor: meta.borderToken,
            color: meta.colorToken,
          }}
        >
          <Icon size={ICON_PX[size]} strokeWidth={2.2} />
        </span>
      </div>

      {showLabel && (
        <figcaption
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-tight"
          style={{
            backgroundColor: meta.tintToken,
            borderColor: meta.borderToken,
            color: meta.colorToken,
          }}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{meta.label}</span>
        </figcaption>
      )}
    </figure>
  );
}

export function IsometricSlabs({ hours }: { hours: number }) {
  const { isOff } = useFxConfig();
  const safeHours = Number.isFinite(hours) && hours > 0 ? hours : 0;
  const totalSlabs = 4;
  const filledCount = Math.min(totalSlabs, Math.max(0, Math.ceil(safeHours / 8)));

  return (
    <div
      className="hidden sm:flex items-center justify-center w-28 h-24 shrink-0 overflow-visible"
      aria-hidden="true"
      data-fx-off={isOff ? 'true' : undefined}
    >
      <div className="iso flex flex-col-reverse gap-1">
        {Array.from({ length: totalSlabs }, (_, i) => {
          const active = i < filledCount;
          return (
            <div key={i} className={`slab3d ${active ? '' : 'empty'}`}>
              <div className="top" />
              <div className="front" />
              <div className="side" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
