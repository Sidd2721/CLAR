import React from 'react';
import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import {
  Bricolage_Grotesque,
  DM_Sans,
  Geist,
  Inter,
  Manrope,
  Outfit,
  Plus_Jakarta_Sans,
  Sora,
} from 'next/font/google';
import { Providers } from '@/components/providers';
import {
  CLAR_COOKIES,
  THEME_BOOTSTRAP_SCRIPT,
  isValidFx,
  isValidMode,
  normalizeTheme,
} from '@/lib/theme-config';
import './globals.css';

/* Active default theme fonts (preloaded) */
const bricolage = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  weight: ['600', '700', '800'],
  variable: '--font-bricolage',
  display: 'swap',
  preload: true,
});

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
  preload: true,
});

/* Secondary theme fonts (loaded on demand when selected, preload: false) */
const sora = Sora({
  subsets: ['latin', 'latin-ext'],
  weight: ['600', '700'],
  variable: '--font-sora',
  display: 'swap',
  preload: false,
});

const dmSans = DM_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
  preload: false,
});

const outfit = Outfit({
  subsets: ['latin', 'latin-ext'],
  weight: ['600', '700'],
  variable: '--font-outfit',
  display: 'swap',
  preload: false,
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
  preload: false,
});

const geist = Geist({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-geist',
  display: 'swap',
  preload: false,
});

const manrope = Manrope({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: 'CLAR — See what a purchase really costs before you pay',
    template: '%s — CLAR',
  },
  description:
    'A calm pause before spending. Check work-hour cost, goal impact, and reference rates with no bank access, no payments, and no tracking.',
  keywords: [
    'spending check',
    'work hours calculator',
    'mindful spending',
    'financial clarity',
    'CLAR',
  ],
  authors: [{ name: 'CLAR' }],
  openGraph: {
    type: 'website',
    title: 'CLAR — See what a purchase really costs before you pay',
    description:
      'Check work-hour cost, goal delay, and deterministic reasons before buying. No bank access, no payments, no tracking.',
    siteName: 'CLAR',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F7FB' },
    { media: '(prefers-color-scheme: dark)', color: '#060A17' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const rawTheme = cookieStore.get(CLAR_COOKIES.theme)?.value;
  const rawMode = cookieStore.get(CLAR_COOKIES.mode)?.value;
  const rawFx = cookieStore.get(CLAR_COOKIES.fx)?.value;

  const initialTheme = normalizeTheme(rawTheme);
  const resolvedServerMode =
    isValidMode(rawMode) && rawMode !== 'system' ? rawMode : undefined;
  const resolvedServerFx =
    isValidFx(rawFx) && rawFx !== 'auto' ? rawFx : undefined;

  return (
    <html
      lang="en"
      data-theme={initialTheme}
      data-palette={initialTheme}
      data-mode={resolvedServerMode}
      data-fx={resolvedServerFx}
      className={resolvedServerMode === 'dark' ? 'dark' : undefined}
      style={resolvedServerMode ? { colorScheme: resolvedServerMode } : undefined}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body
        className={`${bricolage.variable} ${inter.variable} ${sora.variable} ${dmSans.variable} ${outfit.variable} ${plusJakarta.variable} ${geist.variable} ${manrope.variable} font-sans antialiased`}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-lg"
        >
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
