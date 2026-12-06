'use client';

export function HeroPoster({ hours = 16 }: { hours?: number }) {
  const days = Math.min(5, Math.max(1, Math.ceil(hours / 8)));
  return (
    <div
      className="relative flex h-[280px] sm:h-[340px] w-full items-center justify-center overflow-hidden rounded-[24px] glass gborder p-6"
      aria-label="Time cost slabs and gold reference coin preview"
    >
      <svg
        viewBox="0 0 360 240"
        className="w-full h-full max-w-[340px] parallax-prop"
        style={{ ['--depth' as string]: '0.65' }}
        role="img"
        aria-label="Time slabs illustration"
      >
        <defs>
          <linearGradient id="posterSlab" x1="0" x2="1">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#2DD4BF" />
          </linearGradient>
          <linearGradient id="posterGold" x1="0" x2="1">
            <stop offset="0%" stopColor="#FFE9A8" />
            <stop offset="55%" stopColor="#F5C451" />
            <stop offset="100%" stopColor="#D99A1E" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => {
          const y = 164 - i * 26;
          const active = i < days;
          return (
            <g key={i} transform={`translate(28, ${y})`}>
              <rect
                x="0"
                y="0"
                width="206"
                height="18"
                rx="6"
                fill={active ? 'url(#posterSlab)' : 'rgba(148,163,255,0.12)'}
                stroke="rgba(148,163,255,0.28)"
              />
            </g>
          );
        })}
        <g transform="translate(286, 98)">
          <circle cx="0" cy="0" r="34" fill="url(#posterGold)" stroke="#FFE9A8" strokeWidth="2" />
          <text
            x="0"
            y="10"
            textAnchor="middle"
            fill="#0C1226"
            fontSize="28"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            ₹
          </text>
        </g>
      </svg>
    </div>
  );
}
