export type ClarTheme =
  | 'indigo-night'
  | 'ocean-ink'
  | 'violet-dusk'
  | 'graphite-ice'
  | 'clarity-classic';

/** Backwards-compatible alias for earlier palette callers. */
export type ClarPalette = ClarTheme;

export type ClarMode = 'light' | 'dark' | 'system';
export type ResolvedClarMode = 'light' | 'dark';

export type ClarFxPreference = 'full' | 'lite' | 'off' | 'auto';
export type ResolvedClarFx = 'full' | 'lite' | 'off';

export const CLAR_COOKIES = {
  theme: 'clar_theme',
  mode: 'clar_mode',
  fx: 'clar_fx',
  cursor: 'clar_cursor',
} as const;

export const LEGACY_PALETTE_STORAGE_KEY = 'clar_palette';
export const LEGACY_THEME_STORAGE_KEY = 'theme';

export const DEFAULT_THEME: ClarTheme = 'indigo-night';
export const DEFAULT_MODE: ClarMode = 'system';
export const DEFAULT_FX: ClarFxPreference = 'auto';
export const DEFAULT_CURSOR = true;

export interface ThemeFontMeta {
  display: string;
  body: string;
  numeric: string;
  singleFamily?: boolean;
  /** True when numeric elements fall back to Inter first (e.g. DM Sans lacks GSUB tnum). */
  numericUsesInterFallback?: boolean;
}

export interface ThemeMeta {
  id: ClarTheme;
  label: string;
  shortLabel: string;
  description: string;
  liquidBehavior: string;
  atmosphereRecipe: string;
  swatches: readonly [string, string, string];
  gradientCss: string;
  fonts: ThemeFontMeta;
  isDefault?: boolean;
  contrastNote?: string;
}

export const THEMES: readonly ThemeMeta[] = [
  {
    id: 'indigo-night',
    label: 'Indigo Night',
    shortLabel: 'Indigo',
    description: 'Deep-space indigo, sky & teal aurora (default)',
    liquidBehavior: 'Glassy and luminous',
    atmosphereRecipe: 'Deep-space indigo with slow aurora blobs',
    swatches: ['#4F46E5', '#0EA5E9', '#14B8A6'],
    gradientCss: 'linear-gradient(135deg, #4F46E5 0%, #0EA5E9 55%, #14B8A6 100%)',
    fonts: {
      display: 'Bricolage Grotesque',
      body: 'Inter',
      numeric: 'Inter',
    },
    isDefault: true,
  },
  {
    id: 'ocean-ink',
    label: 'Ocean Ink',
    shortLabel: 'Ocean',
    description: 'Navy-teal depth with mineral cyan light',
    liquidBehavior: 'Water with visible surface waves',
    atmosphereRecipe: 'Deep-water caustic light, wave-line horizon',
    swatches: ['#155E75', '#22D3EE', '#818CF8'],
    gradientCss: 'linear-gradient(135deg, #155E75 0%, #22D3EE 55%, #818CF8 100%)',
    fonts: {
      display: 'Sora',
      body: 'DM Sans',
      numeric: 'Inter',
      numericUsesInterFallback: true,
    },
  },
  {
    id: 'violet-dusk',
    label: 'Violet Dusk',
    shortLabel: 'Violet',
    description: 'Twilight violet with soft orchid glow',
    liquidBehavior: 'Satin, viscous, slower',
    atmosphereRecipe: 'Twilight gradient with slow nebula blobs',
    swatches: ['#6D28D9', '#A78BFA', '#F0ABFC'],
    gradientCss: 'linear-gradient(135deg, #6D28D9 0%, #A78BFA 55%, #F0ABFC 100%)',
    fonts: {
      display: 'Outfit',
      body: 'Plus Jakarta Sans',
      numeric: 'Plus Jakarta Sans',
    },
  },
  {
    id: 'graphite-ice',
    label: 'Graphite Ice',
    shortLabel: 'Graphite',
    description: 'Neutral monochrome graphite with electric blue',
    liquidBehavior: 'Mercury and chrome, lower saturation',
    atmosphereRecipe: 'Monochrome subtle grid and specular light',
    swatches: ['#2563EB', '#60A5FA', '#E2E8F0'],
    gradientCss: 'linear-gradient(135deg, #2563EB 0%, #60A5FA 55%, #E2E8F0 100%)',
    fonts: {
      display: 'Geist',
      body: 'Geist',
      numeric: 'Geist',
      singleFamily: true,
    },
  },
  {
    id: 'clarity-classic',
    label: 'Clarity Classic',
    shortLabel: 'Classic',
    description: 'Original navy ink with Clarity Teal',
    liquidBehavior: 'Teal-tinted glass',
    atmosphereRecipe: 'Clean navy with teal rim light',
    swatches: ['#0F766E', '#2DD4BF', '#38BDF8'],
    gradientCss: 'linear-gradient(135deg, #0F766E 0%, #2DD4BF 55%, #38BDF8 100%)',
    fonts: {
      display: 'Manrope',
      body: 'Manrope',
      numeric: 'Manrope',
      singleFamily: true,
    },
    contrastNote:
      'Teal sits adjacent to ALLOW green; icons and verdict labels always remain distinct.',
  },
] as const;

export const THEME_IDS: readonly ClarTheme[] = THEMES.map((t) => t.id);

export const THEME_MAP: Record<ClarTheme, ThemeMeta> = THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ClarTheme, ThemeMeta>
);

export function isValidTheme(value: unknown): value is ClarTheme {
  return (
    value === 'indigo-night' ||
    value === 'ocean-ink' ||
    value === 'violet-dusk' ||
    value === 'graphite-ice' ||
    value === 'clarity-classic'
  );
}

export function isValidMode(value: unknown): value is ClarMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function isValidFx(value: unknown): value is ClarFxPreference {
  return value === 'full' || value === 'lite' || value === 'off' || value === 'auto';
}

export function normalizeTheme(value: unknown): ClarTheme {
  return isValidTheme(value) ? value : DEFAULT_THEME;
}

export function normalizeMode(value: unknown): ClarMode {
  return isValidMode(value) ? value : DEFAULT_MODE;
}

export function normalizeFx(value: unknown): ClarFxPreference {
  return isValidFx(value) ? value : DEFAULT_FX;
}

export function normalizeCursor(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'false' || value === '0' || value === 'off') return false;
  if (value === 'true' || value === '1' || value === 'on') return true;
  return DEFAULT_CURSOR;
}

export function getThemeMeta(theme: ClarTheme): ThemeMeta {
  return THEME_MAP[theme] ?? THEME_MAP[DEFAULT_THEME];
}

export function resolveSystemMode(): ResolvedClarMode {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveMode(mode: ClarMode): ResolvedClarMode {
  return mode === 'system' ? resolveSystemMode() : mode;
}

export function resolveFxAuto(): ResolvedClarFx {
  if (typeof window === 'undefined') return 'full';
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'off';
    }
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const lowHardware =
      Boolean(nav.connection?.saveData) ||
      (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) ||
      (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) ||
      (window.matchMedia?.('(pointer: coarse)').matches && window.innerWidth < 768);
    return lowHardware ? 'lite' : 'full';
  } catch {
    return 'full';
  }
}

export function resolveFx(fx: ClarFxPreference): ResolvedClarFx {
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return 'off';
  }
  return fx === 'auto' ? resolveFxAuto() : fx;
}

/** Legacy compatibility helper for callers expecting ClarPalette. */
export function toLegacyPalette(theme: ClarTheme): ClarPalette {
  return theme;
}

export function isLegacyPalette(value: unknown): value is ClarPalette {
  return isValidTheme(value);
}

/**
 * Blocking inline head script (Appendix B1) so first paint already carries
 * data-theme, data-mode, data-fx, colorScheme, and .dark without flash.
 */
export const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var d=document.documentElement,c=document.cookie;var g=function(k){var m=c.match(new RegExp('(?:^|; )'+k+'=([^;]*)'));return m?decodeURIComponent(m[1]):null};var vt=function(v){return v==='indigo-night'||v==='ocean-ink'||v==='violet-dusk'||v==='graphite-ice'||v==='clarity-classic'};var t=g('clar_theme')||localStorage.getItem('clar_theme')||localStorage.getItem('clar_palette')||'indigo-night';if(!vt(t))t='indigo-night';var m=g('clar_mode')||localStorage.getItem('clar_mode')||localStorage.getItem('theme')||'system';if(m!=='light'&&m!=='dark'&&m!=='system')m='system';if(m==='system')m=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var f=g('clar_fx')||localStorage.getItem('clar_fx')||'auto';if(f!=='full'&&f!=='lite'&&f!=='off'&&f!=='auto')f='auto';if(f==='auto'){var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;var lite=(navigator.connection&&navigator.connection.saveData)||(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(matchMedia('(pointer: coarse)').matches&&innerWidth<768);f=rm?'off':(lite?'lite':'full')}else if(matchMedia('(prefers-reduced-motion: reduce)').matches){f='off'}d.dataset.theme=t;d.dataset.palette=t;d.dataset.mode=m;d.dataset.fx=f;d.style.colorScheme=m;d.classList.toggle('dark',m==='dark')}catch(e){}})();`;
