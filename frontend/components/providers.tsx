'use client';

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/lib/context/auth-context';
import { PersonaProvider } from '@/contexts/PersonaContext';
import { SessionProvider } from '@/contexts/SessionContext';
import { Toaster } from '@/components/ui/sonner';
import { Atmosphere } from '@/components/atmosphere';
import { PauseCursor } from '@/components/clar/pause-cursor';
import { RouteProgress } from '@/components/clar/route-progress';
import { LiquidGooFilter } from '@/components/clar/liquid-goo';

export type ClarPalette = 'indigo-night' | 'ocean-ink' | 'violet-dusk';
const PALETTE_KEY = 'clar_palette';

interface PaletteContextValue {
  palette: ClarPalette;
  setPalette: (palette: ClarPalette) => void;
}

const PaletteContext = createContext<PaletteContextValue>({
  palette: 'indigo-night',
  setPalette: () => {},
});

export function usePalette() {
  return useContext(PaletteContext);
}

function PaletteProvider({ children }: { children: ReactNode }) {
  const [palette, setPaletteState] = useState<ClarPalette>('indigo-night');

  useEffect(() => {
    try {
      const stored = localStorage.getItem(PALETTE_KEY) as ClarPalette | null;
      if (stored === 'indigo-night' || stored === 'ocean-ink' || stored === 'violet-dusk') {
        setPaletteState(stored);
        document.documentElement.dataset.palette = stored;
      } else {
        document.documentElement.dataset.palette = 'indigo-night';
      }
    } catch {
      document.documentElement.dataset.palette = 'indigo-night';
    }
  }, []);

  const setPalette = useCallback((next: ClarPalette) => {
    setPaletteState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.palette = next;
    }
    try {
      localStorage.setItem(PALETTE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  return (
    <PaletteContext.Provider value={{ palette, setPalette }}>
      {children}
    </PaletteContext.Provider>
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
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <PaletteProvider>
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
          </PaletteProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
