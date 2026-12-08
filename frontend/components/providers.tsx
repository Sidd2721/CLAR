'use client';

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { useTheme } from 'next-themes';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/lib/context/auth-context';
import { PersonaProvider } from '@/contexts/PersonaContext';
import { SessionProvider } from '@/contexts/SessionContext';
import { Toaster } from '@/components/ui/sonner';
import { Atmosphere } from '@/components/atmosphere';
import { PauseCursor } from '@/components/clar/pause-cursor';
import { RouteProgress } from '@/components/clar/route-progress';
import { LiquidGooFilter } from '@/components/clar/liquid-goo';
import {
  CLAR_COOKIES,
  DEFAULT_CURSOR,
  DEFAULT_FX,
  DEFAULT_MODE,
  DEFAULT_THEME,
  LEGACY_PALETTE_STORAGE_KEY,
  LEGACY_THEME_STORAGE_KEY,
  getThemeMeta,
  normalizeCursor,
  normalizeFx,
  normalizeMode,
  normalizeTheme,
  resolveFx,
  resolveMode,
  type ClarFxPreference,
  type ClarMode,
  type ClarPalette,
  type ClarTheme,
  type ResolvedClarFx,
  type ResolvedClarMode,
} from '@/lib/theme-config';
import {
  createCachedRectTracker,
  resetAdaptiveDowngradeSampler,
  subscribeAdaptiveDowngrade,
  subscribePointer,
} from '@/lib/scheduler';
import { switchThemeWithReveal } from '@/lib/view-transitions';

export type { ClarPalette, ClarTheme, ClarMode, ClarFxPreference, ResolvedClarMode, ResolvedClarFx };

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
}

function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

export interface OriginPoint {
  x: number;
  y: number;
}

export interface ClarThemeContextValue {
  theme: ClarTheme;
  mode: ClarMode;
  resolvedMode: ResolvedClarMode;
  fxPreference: ClarFxPreference;
  fx: ResolvedClarFx;
  downgradedForSession: boolean;
  cursorEnabled: boolean;
  setThemeName: (next: ClarTheme, origin?: OriginPoint) => void;
  setMode: (next: ClarMode, origin?: OriginPoint) => void;
  setFxPreference: (next: ClarFxPreference) => void;
  setCursorEnabled: (next: boolean) => void;
  announce: (message: string) => void;
}

const ClarThemeContext = createContext<ClarThemeContextValue>({
  theme: DEFAULT_THEME,
  mode: DEFAULT_MODE,
  resolvedMode: 'dark',
  fxPreference: DEFAULT_FX,
  fx: 'full',
  downgradedForSession: false,
  cursorEnabled: DEFAULT_CURSOR,
  setThemeName: () => {},
  setMode: () => {},
  setFxPreference: () => {},
  setCursorEnabled: () => {},
  announce: () => {},
});

export function useClarTheme() {
  return useContext(ClarThemeContext);
}

/** Backwards-compatible palette hook used by existing Settings and Design System callers. */
export function usePalette() {
  const { theme, setThemeName } = useClarTheme();
  return {
    palette: theme,
    setPalette: (next: ClarPalette, origin?: OriginPoint) => setThemeName(next, origin),
  };
}

function downgradeOneTier(current: ResolvedClarFx): ResolvedClarFx {
  if (current === 'full') return 'lite';
  if (current === 'lite') return 'off';
  return 'off';
}

function ClarThemeProviderInner({ children }: { children: ReactNode }) {
  const { setTheme: setNextThemesMode, resolvedTheme: nextThemesResolved } = useTheme();

  const [theme, setThemeState] = useState<ClarTheme>(DEFAULT_THEME);
  const [mode, setModeState] = useState<ClarMode>(DEFAULT_MODE);
  const [resolvedMode, setResolvedMode] = useState<ResolvedClarMode>('dark');
  const [fxPreference, setFxPreferenceState] = useState<ClarFxPreference>(DEFAULT_FX);
  const [fx, setFxState] = useState<ResolvedClarFx>('full');
  const [downgradedForSession, setDowngradedForSession] = useState(false);
  const [cursorEnabled, setCursorEnabledState] = useState<boolean>(DEFAULT_CURSOR);
  const [announcement, setAnnouncement] = useState('');
  const announceTimerRef = useRef<number | null>(null);

  const announce = useCallback((message: string) => {
    if (announceTimerRef.current !== null) {
      window.clearTimeout(announceTimerRef.current);
    }
    setAnnouncement('');
    window.requestAnimationFrame(() => {
      setAnnouncement(message);
    });
    announceTimerRef.current = window.setTimeout(() => {
      setAnnouncement('');
      announceTimerRef.current = null;
    }, 3000);
  }, []);

  const applyThemeDom = useCallback(
    (nextTheme: ClarTheme, nextResolvedMode: ResolvedClarMode, nextFx: ResolvedClarFx) => {
      if (typeof document === 'undefined') return;
      const root = document.documentElement;
      root.dataset.theme = nextTheme;
      root.dataset.palette = nextTheme;
      root.dataset.mode = nextResolvedMode;
      root.dataset.fx = nextFx;
      root.style.colorScheme = nextResolvedMode;
      root.classList.toggle('dark', nextResolvedMode === 'dark');
    },
    []
  );

  // Hydrate initial state from DOM/cookies/localStorage synchronously on mount without flashing
  useEffect(() => {
    const root = document.documentElement;
    const initialTheme = normalizeTheme(
      readCookie(CLAR_COOKIES.theme) ??
        safeStorageGet(CLAR_COOKIES.theme) ??
        safeStorageGet(LEGACY_PALETTE_STORAGE_KEY) ??
        root.dataset.theme
    );
    const initialMode = normalizeMode(
      readCookie(CLAR_COOKIES.mode) ??
        safeStorageGet(CLAR_COOKIES.mode) ??
        safeStorageGet(LEGACY_THEME_STORAGE_KEY) ??
        DEFAULT_MODE
    );
    const initialFxPref = normalizeFx(
      readCookie(CLAR_COOKIES.fx) ?? safeStorageGet(CLAR_COOKIES.fx) ?? DEFAULT_FX
    );
    const initialCursor = normalizeCursor(
      readCookie(CLAR_COOKIES.cursor) ?? safeStorageGet(CLAR_COOKIES.cursor) ?? DEFAULT_CURSOR
    );

    const initialResolvedMode = resolveMode(initialMode);
    const initialResolvedFx = resolveFx(initialFxPref);

    setThemeState(initialTheme);
    setModeState(initialMode);
    setResolvedMode(initialResolvedMode);
    setFxPreferenceState(initialFxPref);
    setFxState(initialResolvedFx);
    setCursorEnabledState(initialCursor);
    setNextThemesMode(initialMode);
    applyThemeDom(initialTheme, initialResolvedMode, initialResolvedFx);
    root.dataset.cursor = initialCursor ? 'on' : 'off';
  }, [applyThemeDom, setNextThemesMode]);

  // Keep DOM attributes synchronized if next-themes updates via external caller
  useEffect(() => {
    if (nextThemesResolved !== 'light' && nextThemesResolved !== 'dark') return;
    setResolvedMode(nextThemesResolved);
    applyThemeDom(theme, nextThemesResolved, fx);
  }, [nextThemesResolved, theme, fx, applyThemeDom]);

  // Listen for system color scheme and reduced-motion changes
  useEffect(() => {
    const colorMql = window.matchMedia?.('(prefers-color-scheme: dark)');
    const motionMql = window.matchMedia?.('(prefers-reduced-motion: reduce)');

    const onColorChange = () => {
      if (mode === 'system') {
        const nextResolved = resolveMode('system');
        setResolvedMode(nextResolved);
        applyThemeDom(theme, nextResolved, fx);
      }
    };

    const onMotionChange = () => {
      const nextResolvedFx = resolveFx(fxPreference);
      setFxState(nextResolvedFx);
      applyThemeDom(theme, resolvedMode, nextResolvedFx);
    };

    colorMql?.addEventListener?.('change', onColorChange);
    motionMql?.addEventListener?.('change', onMotionChange);
    return () => {
      colorMql?.removeEventListener?.('change', onColorChange);
      motionMql?.removeEventListener?.('change', onMotionChange);
    };
  }, [mode, theme, fx, fxPreference, resolvedMode, applyThemeDom]);

  // Silent 90-frame > 24ms adaptive downgrade (Spec 9.1) when in auto mode
  useEffect(() => {
    if (fxPreference !== 'auto' || fx === 'off') return;
    return subscribeAdaptiveDowngrade(() => {
      setFxState((prev) => {
        const next = downgradeOneTier(prev);
        if (next !== prev) {
          setDowngradedForSession(true);
          document.documentElement.dataset.fx = next;
        }
        return next;
      });
    });
  }, [fxPreference, fx]);

  // Delegated [data-spot] glow-follow listener using shared passive pointer + cached rects (Appendix B6)
  useEffect(() => {
    if (fx === 'off') return;
    const rectTracker = createCachedRectTracker();
    let lastEl: HTMLElement | null = null;

    const unsubscribe = subscribePointer((state) => {
      if (!state.active || state.pointerType !== 'mouse') return;
      const target = state.target as Element | null;
      const spotEl = target?.closest?.('[data-spot]') as HTMLElement | null;
      if (!spotEl) return;

      if (spotEl !== lastEl) {
        rectTracker.observe(spotEl);
        lastEl = spotEl;
      }
      const rect = rectTracker.getRect(spotEl);
      if (!rect) return;

      spotEl.style.setProperty('--mx', `${Math.round(state.x - rect.left)}px`);
      spotEl.style.setProperty('--my', `${Math.round(state.y - rect.top)}px`);
    });

    return () => {
      unsubscribe();
      rectTracker.disconnect();
    };
  }, [fx]);

  const setThemeName = useCallback(
    (next: ClarTheme, origin?: OriginPoint) => {
      const valid = normalizeTheme(next);
      const apply = () => {
        setThemeState(valid);
        applyThemeDom(valid, resolvedMode, fx);
        writeCookie(CLAR_COOKIES.theme, valid);
        safeStorageSet(CLAR_COOKIES.theme, valid);
        safeStorageSet(LEGACY_PALETTE_STORAGE_KEY, valid);
      };
      switchThemeWithReveal(apply, origin?.x, origin?.y);
      const meta = getThemeMeta(valid);
      announce(`Theme changed to ${meta.label}`);
    },
    [resolvedMode, fx, applyThemeDom, announce]
  );

  const setMode = useCallback(
    (next: ClarMode, origin?: OriginPoint) => {
      const valid = normalizeMode(next);
      const nextResolved = resolveMode(valid);
      const apply = () => {
        setModeState(valid);
        setResolvedMode(nextResolved);
        setNextThemesMode(valid);
        applyThemeDom(theme, nextResolved, fx);
        writeCookie(CLAR_COOKIES.mode, valid);
        safeStorageSet(CLAR_COOKIES.mode, valid);
        safeStorageSet(LEGACY_THEME_STORAGE_KEY, valid);
      };
      switchThemeWithReveal(apply, origin?.x, origin?.y);
      announce(
        valid === 'system'
          ? `Color mode set to system (${nextResolved})`
          : `Color mode changed to ${valid}`
      );
    },
    [theme, fx, applyThemeDom, setNextThemesMode, announce]
  );

  const setFxPreference = useCallback(
    (next: ClarFxPreference) => {
      const valid = normalizeFx(next);
      const nextResolved = resolveFx(valid);
      setDowngradedForSession(false);
      resetAdaptiveDowngradeSampler();
      setFxPreferenceState(valid);
      setFxState(nextResolved);
      applyThemeDom(theme, resolvedMode, nextResolved);
      writeCookie(CLAR_COOKIES.fx, valid);
      safeStorageSet(CLAR_COOKIES.fx, valid);
      announce(`Effects set to ${valid === 'auto' ? `auto (${nextResolved})` : valid}`);
    },
    [theme, resolvedMode, applyThemeDom, announce]
  );

  const setCursorEnabled = useCallback(
    (next: boolean) => {
      const boolVal = Boolean(next);
      setCursorEnabledState(boolVal);
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.cursor = boolVal ? 'on' : 'off';
      }
      writeCookie(CLAR_COOKIES.cursor, boolVal ? 'true' : 'false');
      safeStorageSet(CLAR_COOKIES.cursor, boolVal ? 'true' : 'false');
      announce(boolVal ? 'Liquid cursor enabled' : 'Liquid cursor disabled');
    },
    [announce]
  );

  const value = useMemo<ClarThemeContextValue>(
    () => ({
      theme,
      mode,
      resolvedMode,
      fxPreference,
      fx,
      downgradedForSession,
      cursorEnabled,
      setThemeName,
      setMode,
      setFxPreference,
      setCursorEnabled,
      announce,
    }),
    [
      theme,
      mode,
      resolvedMode,
      fxPreference,
      fx,
      downgradedForSession,
      cursorEnabled,
      setThemeName,
      setMode,
      setFxPreference,
      setCursorEnabled,
      announce,
    ]
  );

  return (
    <ClarThemeContext.Provider value={value}>
      {children}
      <div
        id="clar-theme-announcer"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>
    </ClarThemeContext.Provider>
  );
}

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <ClarThemeProviderInner>
            <SessionProvider>
              <AuthProvider>
                <PersonaProvider>
                  <LiquidGooFilter />
                  <Atmosphere />
                  <Suspense fallback={null}>
                    <RouteProgress />
                  </Suspense>
                  <div className="relative z-10 min-h-screen flex flex-col">
                    {children}
                  </div>
                  <PauseCursor />
                  <Toaster position="bottom-right" />
                </PersonaProvider>
              </AuthProvider>
            </SessionProvider>
          </ClarThemeProviderInner>
        </ThemeProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
