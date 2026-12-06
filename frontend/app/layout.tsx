import React from 'react';
import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Inter, Manrope } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { Providers } from '@/components/providers';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  weight: ['600', '700', '800'],
  variable: '--font-bricolage',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin', 'latin-ext'],
  weight: ['600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const IS_VERCEL = process.env.VERCEL === '1';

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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-palette="indigo-night" suppressHydrationWarning>
      <body
        className={`${bricolage.variable} ${manrope.variable} ${inter.variable} font-sans antialiased`}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-lg"
        >
          Skip to main content
        </a>
        <Providers>{children}</Providers>
        {IS_VERCEL && <Analytics />}
      </body>
    </html>
  );
}
