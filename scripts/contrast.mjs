// WCAG 2.2 AA contrast verification across Midnight Clarity palettes (Daybreak light & Midnight dark)
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(fg, bg, alpha) {
  return [
    Math.round(fg[0] * alpha + bg[0] * (1 - alpha)),
    Math.round(fg[1] * alpha + bg[1] * (1 - alpha)),
    Math.round(fg[2] * alpha + bg[2] * (1 - alpha)),
  ];
}

function luminance([r, g, b]) {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const PALETTES = {
  'indigo-night': {
    light: {
      canvas: '#F5F7FB',
      canvas2: '#ECEFF7',
      surface: '#FFFFFF',
      ink: '#0C1226',
      ink2: '#46506B',
      ink3: '#5A6483',
      brand: '#4F46E5',
      brandText: '#4338CA',
      onBrand: '#FFFFFF',
      tealText: '#0F766E',
      allow: '#15803D',
      allowBg: '#DCFCE7',
      warn: '#B45309',
      warnBg: '#FEF3C7',
      reflect: '#B91C1C',
      reflectBg: '#FEE2E2',
      glowA: ['#4F46E5', 0.28],
    },
    dark: {
      canvas: '#060A17',
      canvas2: '#0A1022',
      surface: '#0E1530',
      ink: '#EEF1FB',
      ink2: '#A7B0CF',
      ink3: '#8E99BD',
      brand: '#818CF8',
      brandText: '#A5B4FC',
      onBrand: '#0B1020',
      tealText: '#2DD4BF',
      allow: '#4ADE80',
      allowBg: ['#4ADE80', 0.14],
      warn: '#FBBF24',
      warnBg: ['#FBBF24', 0.14],
      reflect: '#F87171',
      reflectBg: ['#F87171', 0.14],
      glowA: ['#6366F1', 0.38],
    },
  },
  'ocean-ink': {
    light: {
      canvas: '#F2F8FB',
      canvas2: '#E6F1F7',
      surface: '#FFFFFF',
      ink: '#08202E',
      ink2: '#3B5868',
      ink3: '#4B697A',
      brand: '#0369A1',
      brandText: '#075985',
      onBrand: '#FFFFFF',
      tealText: '#0F766E',
      allow: '#15803D',
      allowBg: '#DCFCE7',
      warn: '#B45309',
      warnBg: '#FEF3C7',
      reflect: '#B91C1C',
      reflectBg: '#FEE2E2',
      glowA: ['#0369A1', 0.24],
    },
    dark: {
      canvas: '#04111A',
      canvas2: '#071824',
      surface: '#0A1D2B',
      ink: '#EAF6FC',
      ink2: '#9EC1D4',
      ink3: '#83A9BE',
      brand: '#38BDF8',
      brandText: '#7DD3FC',
      onBrand: '#08202E',
      tealText: '#2DD4BF',
      allow: '#4ADE80',
      allowBg: ['#4ADE80', 0.14],
      warn: '#FBBF24',
      warnBg: ['#FBBF24', 0.14],
      reflect: '#F87171',
      reflectBg: ['#F87171', 0.14],
      glowA: ['#0EA5E9', 0.34],
    },
  },
  'violet-dusk': {
    light: {
      canvas: '#F7F5FD',
      canvas2: '#EDE9FA',
      surface: '#FFFFFF',
      ink: '#17102B',
      ink2: '#50466D',
      ink3: '#615680',
      brand: '#6D28D9',
      brandText: '#5B21B6',
      onBrand: '#FFFFFF',
      tealText: '#0F766E',
      allow: '#15803D',
      allowBg: '#DCFCE7',
      warn: '#B45309',
      warnBg: '#FEF3C7',
      reflect: '#B91C1C',
      reflectBg: '#FEE2E2',
      glowA: ['#6D28D9', 0.24],
    },
    dark: {
      canvas: '#0A0716',
      canvas2: '#0F0B20',
      surface: '#130E27',
      ink: '#F2EEFD',
      ink2: '#B5ABD6',
      ink3: '#958AB8',
      brand: '#A78BFA',
      brandText: '#C4B5FD',
      onBrand: '#17102B',
      tealText: '#2DD4BF',
      allow: '#4ADE80',
      allowBg: ['#4ADE80', 0.14],
      warn: '#FBBF24',
      warnBg: ['#FBBF24', 0.14],
      reflect: '#F87171',
      reflectBg: ['#F87171', 0.14],
      glowA: ['#7C3AED', 0.36],
    },
  },
};

function resolveBg(bg, surfaceHex) {
  if (Array.isArray(bg)) {
    return mixRgb(hexToRgb(bg[0]), hexToRgb(surfaceHex), bg[1]);
  }
  return hexToRgb(bg);
}

let failures = 0;
for (const [paletteName, modes] of Object.entries(PALETTES)) {
  for (const [modeName, t] of Object.entries(modes)) {
    const worstHeroBg = mixRgb(hexToRgb(t.glowA[0]), hexToRgb(t.canvas), t.glowA[1]);
    const glassBg = mixRgb(hexToRgb(t.surface), hexToRgb(t.canvas), 0.68);
    const pairs = [
      ['ink on canvas', hexToRgb(t.ink), hexToRgb(t.canvas), 4.5],
      ['ink on surface', hexToRgb(t.ink), hexToRgb(t.surface), 4.5],
      ['ink2 on canvas', hexToRgb(t.ink2), hexToRgb(t.canvas), 4.5],
      ['ink2 on surface', hexToRgb(t.ink2), hexToRgb(t.surface), 4.5],
      ['ink3 on surface', hexToRgb(t.ink3), hexToRgb(t.surface), 4.5],
      ['ink3 on canvas2', hexToRgb(t.ink3), hexToRgb(t.canvas2), 4.5],
      ['ink2 on glass', hexToRgb(t.ink2), glassBg, 4.5],
      ['brandText on surface', hexToRgb(t.brandText), hexToRgb(t.surface), 4.5],
      ['onBrand on brand', hexToRgb(t.onBrand), hexToRgb(t.brand), 4.5],
      ['tealText on surface', hexToRgb(t.tealText), hexToRgb(t.surface), 4.5],
      ['allow on allowBg', hexToRgb(t.allow), resolveBg(t.allowBg, t.surface), 4.5],
      ['warn on warnBg', hexToRgb(t.warn), resolveBg(t.warnBg, t.surface), 4.5],
      ['reflect on reflectBg', hexToRgb(t.reflect), resolveBg(t.reflectBg, t.surface), 4.5],
      ['hero ink on worst-case glow', hexToRgb(t.ink), worstHeroBg, 4.5],
    ];

    for (const [label, fg, bg, min] of pairs) {
      const ratio = contrast(fg, bg);
      if (ratio < min) {
        failures += 1;
        console.error(`FAIL [${paletteName}/${modeName}] ${label}: ${ratio.toFixed(2)}:1 (min ${min}:1)`);
      }
    }
  }
}

if (failures > 0) {
  console.error(`CONTRAST_CHECK_FAILED=${failures}`);
  process.exit(1);
}
console.log('CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (84 pairs)');
