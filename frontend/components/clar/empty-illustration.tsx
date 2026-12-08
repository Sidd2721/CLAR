'use client';

import { useId } from 'react';

export function IsometricEmptyIllustration({
  variant = 'vessel',
}: {
  variant?: 'vessel' | 'slabs' | 'coins' | 'orb';
}) {
  const uid = useId();

  if (variant === 'coins') {
    return (
      <svg
        viewBox="0 0 120 90"
        className="mx-auto w-28 h-20"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-gold`} x1="0" x2="1">
            <stop offset="0%" stopColor="#FFE9A8" />
            <stop offset="50%" stopColor="#F2C14E" />
            <stop offset="100%" stopColor="#D99A1E" />
          </linearGradient>
        </defs>
        {[0, 1, 2].map((i) => {
          const y = 64 - i * 11;
          return (
            <g key={i} opacity={0.45 + i * 0.25}>
              <ellipse cx="60" cy={y + 4} rx="32" ry="7" fill="var(--hairline)" />
              <ellipse
                cx="60"
                cy={y}
                rx="32"
                ry="7"
                fill={i === 2 ? `url(#${uid}-gold)` : 'var(--sunken)'}
                stroke={i === 2 ? '#FFE9A8' : 'var(--input-border)'}
                strokeWidth="1"
              />
            </g>
          );
        })}
      </svg>
    );
  }

  if (variant === 'orb') {
    return (
      <svg viewBox="0 0 120 90" className="mx-auto w-28 h-20" aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}-orb`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
            <stop offset="55%" stopColor="var(--brand-b)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--brand-a)" stopOpacity="0.65" />
          </radialGradient>
        </defs>
        <circle
          cx="60"
          cy="44"
          r="28"
          fill={`url(#${uid}-orb)`}
          stroke="var(--input-border)"
          strokeWidth="1.25"
        />
        <ellipse cx="60" cy="78" rx="22" ry="4" fill="var(--hairline)" opacity="0.65" />
      </svg>
    );
  }

  if (variant === 'slabs') {
    return (
      <svg viewBox="0 0 140 90" className="mx-auto w-32 h-20" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-slab`} x1="0" x2="1">
            <stop offset="0%" stopColor="var(--brand-a)" stopOpacity="0.82" />
            <stop offset="100%" stopColor="var(--brand-c)" stopOpacity="0.82" />
          </linearGradient>
        </defs>
        {[0, 1, 2].map((i) => {
          const y = 52 - i * 13;
          return (
            <g key={i} transform={`translate(0, ${y})`}>
              <polygon
                points="30,12 70,0 110,12 70,24"
                fill={i === 2 ? `url(#${uid}-slab)` : 'var(--sunken)'}
                stroke="var(--input-border)"
                strokeWidth="1"
              />
              <polygon points="30,12 70,24 70,30 30,18" fill="var(--hairline)" />
              <polygon points="110,12 70,24 70,30 110,18" fill="var(--input-border)" opacity="0.55" />
            </g>
          );
        })}
      </svg>
    );
  }

  /* Default: empty glass vessel (Spec 6.9) */
  return (
    <svg viewBox="0 0 120 96" className="mx-auto w-28 h-22" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-vessel-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--brand-a)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--brand-c)" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={`${uid}-vessel-base`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--brand-a)" stopOpacity="0.22" />
          <stop offset="50%" stopColor="var(--brand-b)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--brand-c)" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="83" rx="28" ry="5" fill="var(--hairline)" opacity="0.6" />
      <rect
        x="34"
        y="16"
        width="52"
        height="62"
        rx="16"
        fill="var(--sunken)"
        fillOpacity="0.55"
        stroke="var(--input-border)"
        strokeWidth="1.5"
      />
      <path
        d="M35.5 64 C44 61 52 67 60 64 C68 61 76 66 84.5 63.5 L84.5 66 C84.5 72.5 79.5 76.5 72 76.5 L48 76.5 C40.5 76.5 35.5 72.5 35.5 66 Z"
        fill={`url(#${uid}-vessel-base)`}
      />
      <ellipse
        cx="60"
        cy="18"
        rx="24"
        ry="4"
        fill={`url(#${uid}-vessel-rim)`}
        stroke="var(--hairline)"
        strokeWidth="1"
      />
      <line
        x1="42"
        y1="28"
        x2="42"
        y2="62"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
