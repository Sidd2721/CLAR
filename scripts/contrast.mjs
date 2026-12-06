// WCAG 2.2 AA contrast verification across CLAR palettes (Indigo Night, Ocean Ink, Violet Dusk) x (light, dark)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
      sunken: '#EBEFF8',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#0C1226',
      ink2: '#44506E',
      ink3: '#58637F',
      brand: '#4F46E5',
      brandText: '#4338CA',
      onBrand: '#FFFFFF',
      controlBorder: '#7A87A8',
      focusRing: '#4338CA',
      tealText: '#0F766E',
      goldText: '#8A6200',
      allow: '#166534',
      allowBg: '#DCFCE7',
      warn: '#92400E',
      warnBg: '#FEF3C7',
      reflect: '#B91C1C',
      reflectBg: '#FEE2E2',
      glowA: ['#4F46E5', 0.14],
      charts: ['#4F46E5', '#0284C7', '#0D9488', '#7C3AED', '#64748B'],
    },
    dark: {
      canvas: '#060A17',
      sunken: '#03060F',
      panel: '#0E1530',
      raised: '#151E40',
      ink: '#E8ECF8',
      ink2: '#A5B0D0',
      ink3: '#8D99BD',
      brand: '#818CF8',
      brandText: '#A5B4FC',
      onBrand: '#060A17',
      controlBorder: '#56659F',
      focusRing: '#A5B4FC',
      tealText: '#2DD4BF',
      goldText: '#E8B923',
      allow: '#4ADE80',
      allowBg: '#0F2A1A',
      warn: '#FBBF24',
      warnBg: '#2E2008',
      reflect: '#F87171',
      reflectBg: '#331013',
      glowA: ['#4F46E5', 0.34],
      charts: ['#818CF8', '#38BDF8', '#2DD4BF', '#A78BFA', '#94A3B8'],
    },
  },
  'ocean-ink': {
    light: {
      canvas: '#F3F8FA',
      sunken: '#E6EFF3',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#08202B',
      ink2: '#3F5560',
      ink3: '#52686F',
      brand: '#0E7490',
      brandText: '#0E7490',
      onBrand: '#FFFFFF',
      controlBorder: '#6B8793',
      focusRing: '#0E7490',
      tealText: '#0F766E',
      goldText: '#8A6200',
      allow: '#166534',
      allowBg: '#DCFCE7',
      warn: '#92400E',
      warnBg: '#FEF3C7',
      reflect: '#B91C1C',
      reflectBg: '#FEE2E2',
      glowA: ['#0891B2', 0.14],
      charts: ['#0E7490', '#2563EB', '#0D9488', '#6D28D9', '#64748B'],
    },
    dark: {
      canvas: '#04101A',
      sunken: '#020A10',
      panel: '#0A1C2B',
      raised: '#10283B',
      ink: '#E4F3F8',
      ink2: '#9DB8C4',
      ink3: '#86A2AF',
      brand: '#22D3EE',
      brandText: '#67E8F9',
      onBrand: '#04101A',
      controlBorder: '#4A7389',
      focusRing: '#67E8F9',
      tealText: '#2DD4BF',
      goldText: '#E8B923',
      allow: '#4ADE80',
      allowBg: '#0F2A1A',
      warn: '#FBBF24',
      warnBg: '#2E2008',
      reflect: '#F87171',
      reflectBg: '#331013',
      glowA: ['#0891B2', 0.34],
      charts: ['#22D3EE', '#60A5FA', '#2DD4BF', '#A78BFA', '#94A3B8'],
    },
  },
  'violet-dusk': {
    light: {
      canvas: '#F8F6FD',
      sunken: '#EFEBF9',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#150C2B',
      ink2: '#4F4468',
      ink3: '#625878',
      brand: '#7C3AED',
      brandText: '#6D28D9',
      onBrand: '#FFFFFF',
      controlBorder: '#857AA6',
      focusRing: '#6D28D9',
      tealText: '#0F766E',
      goldText: '#8A6200',
      allow: '#166534',
      allowBg: '#DCFCE7',
      warn: '#92400E',
      warnBg: '#FEF3C7',
      reflect: '#B91C1C',
      reflectBg: '#FEE2E2',
      glowA: ['#7C3AED', 0.14],
      charts: ['#7C3AED', '#0284C7', '#0D9488', '#4F46E5', '#64748B'],
    },
    dark: {
      canvas: '#0B0716',
      sunken: '#06030D',
      panel: '#150E2A',
      raised: '#1D1438',
      ink: '#EFEAFB',
      ink2: '#B2A8D0',
      ink3: '#9A8FBB',
      brand: '#A78BFA',
      brandText: '#C4B5FD',
      onBrand: '#0B0716',
      controlBorder: '#6A5BA6',
      focusRing: '#C4B5FD',
      tealText: '#2DD4BF',
      goldText: '#E8B923',
      allow: '#4ADE80',
      allowBg: '#0F2A1A',
      warn: '#FBBF24',
      warnBg: '#2E2008',
      reflect: '#F87171',
      reflectBg: '#331013',
      glowA: ['#7C3AED', 0.34],
      charts: ['#A78BFA', '#38BDF8', '#2DD4BF', '#818CF8', '#94A3B8'],
    },
  },
};

function resolveBg(bg, panelHex) {
  if (Array.isArray(bg)) {
    return mixRgb(hexToRgb(bg[0]), hexToRgb(panelHex), bg[1]);
  }
  return hexToRgb(bg);
}

let failures = 0;
let checkedCount = 0;
const reportLines = ['PALETTE | MODE | PAIR | RATIO | MIN | STATUS'];

for (const [paletteName, modes] of Object.entries(PALETTES)) {
  for (const [modeName, t] of Object.entries(modes)) {
    const worstHeroBg = mixRgb(hexToRgb(t.glowA[0]), hexToRgb(t.canvas), t.glowA[1]);
    const glassBg = mixRgb(hexToRgb(t.panel), hexToRgb(t.canvas), 0.72);
    const glassBlobBg = mixRgb(hexToRgb(t.panel), worstHeroBg, 0.72);

    const pairs = [
      ['ink on canvas', hexToRgb(t.ink), hexToRgb(t.canvas), 4.5],
      ['ink on panel', hexToRgb(t.ink), hexToRgb(t.panel), 4.5],
      ['ink on raised', hexToRgb(t.ink), hexToRgb(t.raised), 4.5],
      ['ink on sunken', hexToRgb(t.ink), hexToRgb(t.sunken), 4.5],
      ['ink2 on canvas', hexToRgb(t.ink2), hexToRgb(t.canvas), 4.5],
      ['ink2 on panel', hexToRgb(t.ink2), hexToRgb(t.panel), 4.5],
      ['ink2 on raised', hexToRgb(t.ink2), hexToRgb(t.raised), 4.5],
      ['ink2 on sunken', hexToRgb(t.ink2), hexToRgb(t.sunken), 4.5],
      ['ink2 on glass', hexToRgb(t.ink2), glassBg, 4.5],
      ['ink2 on glass-over-blob', hexToRgb(t.ink2), glassBlobBg, 4.5],
      ['ink3 on canvas', hexToRgb(t.ink3), hexToRgb(t.canvas), 4.5],
      ['ink3 on panel', hexToRgb(t.ink3), hexToRgb(t.panel), 4.5],
      ['ink3 on raised', hexToRgb(t.ink3), hexToRgb(t.raised), 4.5],
      ['ink3 on sunken', hexToRgb(t.ink3), hexToRgb(t.sunken), 4.5],
      ['brandText on canvas', hexToRgb(t.brandText), hexToRgb(t.canvas), 4.5],
      ['brandText on panel', hexToRgb(t.brandText), hexToRgb(t.panel), 4.5],
      ['onBrand on brand', hexToRgb(t.onBrand), hexToRgb(t.brand), 4.5],
      ['tealText on panel', hexToRgb(t.tealText), hexToRgb(t.panel), 4.5],
      ['goldText on panel', hexToRgb(t.goldText), hexToRgb(t.panel), 4.5],
      ['allow on allowBg', hexToRgb(t.allow), resolveBg(t.allowBg, t.panel), 4.5],
      ['warn on warnBg', hexToRgb(t.warn), resolveBg(t.warnBg, t.panel), 4.5],
      ['reflect on reflectBg', hexToRgb(t.reflect), resolveBg(t.reflectBg, t.panel), 4.5],
      ['hero ink on worst-case glow', hexToRgb(t.ink), worstHeroBg, 4.5],
      ['controlBorder on canvas', hexToRgb(t.controlBorder), hexToRgb(t.canvas), 3.0],
      ['controlBorder on panel', hexToRgb(t.controlBorder), hexToRgb(t.panel), 3.0],
      ['focusRing on canvas', hexToRgb(t.focusRing), hexToRgb(t.canvas), 3.0],
      ['focusRing on panel', hexToRgb(t.focusRing), hexToRgb(t.panel), 3.0],
    ];

    t.charts.forEach((hex, idx) => {
      pairs.push([`chart-${idx + 1} on panel`, hexToRgb(hex), hexToRgb(t.panel), 3.0]);
    });

    for (const [label, fg, bg, min] of pairs) {
      checkedCount += 1;
      const ratio = contrast(fg, bg);
      const ok = ratio >= min;
      reportLines.push(
        `${paletteName} | ${modeName} | ${label} | ${ratio.toFixed(2)}:1 | ${min.toFixed(1)}:1 | ${ok ? 'PASS' : 'FAIL'}`
      );
      if (!ok) {
        failures += 1;
        console.error(
          `FAIL [${paletteName}/${modeName}] ${label}: ${ratio.toFixed(2)}:1 (min ${min}:1)`
        );
      }
    }
  }
}

try {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const outPath = path.resolve(__dirname, '..', 'frontend', 'design-evidence', 'contrast.txt');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, reportLines.join('\n') + '\n', 'utf8');
} catch {
  // Best-effort artifact write
}

if (failures > 0) {
  console.error(`CONTRAST_CHECK_FAILED=${failures} of ${checkedCount}`);
  process.exit(1);
}
console.log(
  `CONTRAST_CHECK_PASSED: 0 failures across 3 palettes x 2 modes (${checkedCount} pairs)`
);
