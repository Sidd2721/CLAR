// WCAG 2.2 AA contrast verification across all 5 CLAR themes x 2 modes (10 combinations, Appendix A)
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

const VERDICTS = {
  light: {
    allow: '#166534',
    warn: '#92400E',
    reflect: '#B91C1C',
    tintAlpha: 0.1,
    goldText: '#8A6200',
    tealText: '#0F766E',
  },
  dark: {
    allow: '#4ADE80',
    warn: '#FB923C',
    reflect: '#FCA5A5',
    tintAlpha: 0.16,
    goldText: '#F2C14E',
    tealText: '#2DD4BF',
  },
};

const THEMES = {
  'indigo-night': {
    light: {
      canvas: '#F5F7FB',
      sunken: '#EBEFF8',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#0C1226',
      ink2: '#3B4560',
      ink3: '#566080',
      brandText: '#4F46E5',
      brandBtn: '#4F46E5',
      btnText: '#FFFFFF',
      inputBorder: '#7C86A6',
      glowA: ['#4F46E5', 0.14],
    },
    dark: {
      canvas: '#060A17',
      sunken: '#03060F',
      panel: '#0E1530',
      raised: '#151D3F',
      ink: '#EEF2FF',
      ink2: '#B6BFDD',
      ink3: '#8F99BD',
      brandText: '#A5B4FC',
      brandBtn: '#818CF8',
      btnText: '#060A17',
      inputBorder: '#5A6590',
      glowA: ['#4F46E5', 0.34],
    },
  },
  'ocean-ink': {
    light: {
      canvas: '#F2F8FA',
      sunken: '#E4F0F4',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#08202B',
      ink2: '#2F4A58',
      ink3: '#4E6877',
      brandText: '#0E7490',
      brandBtn: '#0E7490',
      btnText: '#FFFFFF',
      inputBorder: '#6F8E9E',
      glowA: ['#155E75', 0.14],
    },
    dark: {
      canvas: '#04141C',
      sunken: '#020C11',
      panel: '#0A2230',
      raised: '#0F2E40',
      ink: '#E6F6FB',
      ink2: '#A9C8D4',
      ink3: '#84A5B3',
      brandText: '#67E8F9',
      brandBtn: '#22D3EE',
      btnText: '#04141C',
      inputBorder: '#4F7387',
      glowA: ['#155E75', 0.34],
    },
  },
  'violet-dusk': {
    light: {
      canvas: '#F7F5FD',
      sunken: '#EDE8FA',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#1A1033',
      ink2: '#4A3F6B',
      ink3: '#6A5F8C',
      brandText: '#6D28D9',
      brandBtn: '#7C3AED',
      btnText: '#FFFFFF',
      inputBorder: '#8A7FAE',
      glowA: ['#6D28D9', 0.14],
    },
    dark: {
      canvas: '#0B0714',
      sunken: '#06030D',
      panel: '#150E26',
      raised: '#1E1436',
      ink: '#F3EEFF',
      ink2: '#C4B8E6',
      ink3: '#A396CC',
      brandText: '#C4B5FD',
      brandBtn: '#A78BFA',
      btnText: '#0B0714',
      inputBorder: '#6B5E99',
      glowA: ['#6D28D9', 0.34],
    },
  },
  'graphite-ice': {
    light: {
      canvas: '#F4F5F7',
      sunken: '#E7E9EE',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#0F1115',
      ink2: '#3A3F4A',
      ink3: '#586070',
      brandText: '#2563EB',
      brandBtn: '#2563EB',
      btnText: '#FFFFFF',
      inputBorder: '#7D8594',
      glowA: ['#2563EB', 0.12],
    },
    dark: {
      canvas: '#0B0C0F',
      sunken: '#050608',
      panel: '#14161B',
      raised: '#1B1E25',
      ink: '#F1F3F7',
      ink2: '#B4BAC6',
      ink3: '#8E95A3',
      brandText: '#93C5FD',
      brandBtn: '#60A5FA',
      btnText: '#0B0C0F',
      inputBorder: '#667082',
      glowA: ['#2563EB', 0.28],
    },
  },
  'clarity-classic': {
    light: {
      canvas: '#F8FAFC',
      sunken: '#EBF1F6',
      panel: '#FFFFFF',
      raised: '#FFFFFF',
      ink: '#0F172A',
      ink2: '#3B465C',
      ink3: '#556078',
      brandText: '#0F766E',
      brandBtn: '#0F766E',
      btnText: '#FFFFFF',
      inputBorder: '#7C879E',
      glowA: ['#0F766E', 0.12],
    },
    dark: {
      canvas: '#0B1220',
      sunken: '#050A13',
      panel: '#121C30',
      raised: '#1A2540',
      ink: '#F1F5F9',
      ink2: '#B5C0D3',
      ink3: '#8F9BB3',
      brandText: '#5EEAD4',
      brandBtn: '#2DD4BF',
      btnText: '#0B1220',
      inputBorder: '#63708F',
      glowA: ['#0F766E', 0.30],
    },
  },
};

let failures = 0;
let checkedCount = 0;
const reportLines = ['THEME | MODE | PAIR | RATIO | MIN | STATUS'];

for (const [themeName, modes] of Object.entries(THEMES)) {
  for (const [modeName, t] of Object.entries(modes)) {
    const v = VERDICTS[modeName];
    const worstHeroBg = mixRgb(hexToRgb(t.glowA[0]), hexToRgb(t.canvas), t.glowA[1]);
    const glassBg = mixRgb(hexToRgb(t.panel), hexToRgb(t.canvas), 0.78);

    const pairs = [
      ['ink/canvas', hexToRgb(t.ink), hexToRgb(t.canvas), 4.5],
      ['ink2/panel', hexToRgb(t.ink2), hexToRgb(t.panel), 4.5],
      ['ink3/panel', hexToRgb(t.ink3), hexToRgb(t.panel), 4.5],
      ['ink3/raised', hexToRgb(t.ink3), hexToRgb(t.raised), 4.5],
      ['ink2/glass', hexToRgb(t.ink2), glassBg, 4.5],
      ['brandtext/panel', hexToRgb(t.brandText), hexToRgb(t.panel), 4.5],
      ['brandtext/canvas', hexToRgb(t.brandText), hexToRgb(t.canvas), 4.5],
      ['btntext/brandbtn', hexToRgb(t.btnText), hexToRgb(t.brandBtn), 4.5],
      ['brandbtn vs panel (UI)', hexToRgb(t.brandBtn), hexToRgb(t.panel), 3.0],
      ['inputborder/panel', hexToRgb(t.inputBorder), hexToRgb(t.panel), 3.0],
      ['hero ink on worst-case glow', hexToRgb(t.ink), worstHeroBg, 4.5],
      ['goldText on panel', hexToRgb(v.goldText), hexToRgb(t.panel), 4.5],
    ];

    for (const verdictKey of ['allow', 'warn', 'reflect']) {
      const col = hexToRgb(v[verdictKey]);
      for (const surf of ['panel', 'raised']) {
        const surfRgb = hexToRgb(t[surf]);
        const tintRgb = mixRgb(col, surfRgb, v.tintAlpha);
        pairs.push([`${verdictKey}/${surf}`, col, surfRgb, 4.5]);
        pairs.push([`${verdictKey}/${surf}+tint`, col, tintRgb, 4.5]);
      }
    }

    for (const [label, fg, bg, min] of pairs) {
      checkedCount += 1;
      const ratio = contrast(fg, bg);
      const ok = ratio >= min;
      reportLines.push(
        `${themeName} | ${modeName} | ${label} | ${ratio.toFixed(2)}:1 | ${min.toFixed(1)}:1 | ${ok ? 'PASS' : 'FAIL'}`
      );
      if (!ok) {
        failures += 1;
        console.error(
          `FAIL [${themeName}/${modeName}] ${label}: ${ratio.toFixed(2)}:1 (min ${min}:1)`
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
  `CONTRAST_CHECK_PASSED: 0 failures across 5 themes x 2 modes (${checkedCount} pairs)`
);
