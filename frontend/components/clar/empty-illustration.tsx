'use client';

export function IsometricEmptyIllustration({
  variant = 'slabs',
}: {
  variant?: 'slabs' | 'coins' | 'orb';
}) {
  if (variant === 'coins') {
    return (
      <svg
        viewBox="0 0 120 90"
        className="mx-auto w-28 h-20"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="emptyGold" x1="0" x2="1">
            <stop offset="0%" stopColor="#FFE9A8" />
            <stop offset="50%" stopColor="#F5C451" />
            <stop offset="100%" stopColor="#D99A1E" />
          </linearGradient>
        </defs>
        {[0, 1, 2].map((i) => {
          const y = 64 - i * 11;
          return (
            <g key={i} opacity={0.45 + i * 0.25}>
              <ellipse cx="60" cy={y + 4} rx="32" ry="7" fill="var(--line-strong)" />
              <ellipse
                cx="60"
                cy={y}
                rx="32"
                ry="7"
                fill={i === 2 ? 'url(#emptyGold)' : 'var(--canvas-2)'}
                stroke={i === 2 ? '#FFE9A8' : 'var(--line-strong)'}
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
          <radialGradient id="emptyOrb" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#818CF8" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.95" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="44" r="28" fill="url(#emptyOrb)" />
        <ellipse cx="60" cy="78" rx="22" ry="4" fill="var(--line-strong)" opacity="0.5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 140 90" className="mx-auto w-32 h-20" aria-hidden="true">
      <defs>
        <linearGradient id="emptySlabGrad" x1="0" x2="1">
          <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      {[0, 1, 2].map((i) => {
        const y = 52 - i * 13;
        return (
          <g key={i} transform={`translate(0, ${y})`}>
            <polygon
              points="30,12 70,0 110,12 70,24"
              fill={i === 2 ? 'url(#emptySlabGrad)' : 'var(--canvas-2)'}
              stroke="var(--line-strong)"
              strokeWidth="1"
            />
            <polygon
              points="30,12 70,24 70,30 30,18"
              fill="var(--line)"
            />
            <polygon
              points="110,12 70,24 70,30 110,18"
              fill="var(--line-strong)"
            />
          </g>
        );
      })}
    </svg>
  );
}
