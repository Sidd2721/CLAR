'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { useClarTheme } from '@/components/providers';
import { EASE_STANDARD, spring, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export function Reveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { fx } = useFxConfig();

  if (fx === 'off') {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 1, y: fx === 'lite' ? 4 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        fx === 'lite'
          ? { duration: 0.15, ease: EASE_STANDARD }
          : spring.snappy
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  breadcrumb?: Array<{ label: string; href?: string }>;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
}

export function PageHeader({
  title,
  subtitle,
  action,
  breadcrumb,
  headingRef,
}: PageHeaderProps) {
  return (
    <header className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="space-y-2 min-w-0">
        {breadcrumb && breadcrumb.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-ink-3"
          >
            {breadcrumb.map((item, idx) => (
              <React.Fragment key={item.label}>
                {idx > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                {item.href ? (
                  <Link
                    href={item.href}
                    className="hover:text-ink transition-colors rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-ink-2 font-medium">{item.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-[32px] md:text-[40px] font-bold leading-[1.1] tracking-[-0.03em] text-ink outline-none"
        >
          {title}
        </h1>
        {subtitle && (
          <p className="max-w-[64ch] text-base text-ink-2 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export type SectionSurface = 'none' | 'panel' | 'raised' | 'glass';

export interface SectionProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
  surface?: SectionSurface;
}

const SURFACE_CLASSES: Record<SectionSurface, string> = {
  none: '',
  panel:
    'rounded-[20px] border border-line bg-panel p-5 sm:p-6 shadow-[var(--shadow-sm)]',
  raised: 'raised rounded-[20px] p-5 sm:p-6',
  glass: 'glass-tier-a rounded-[20px] p-5 sm:p-6',
};

export function Section({
  title,
  description,
  action,
  children,
  className,
  id,
  surface = 'none',
}: SectionProps) {
  return (
    <section
      id={id}
      aria-label={title}
      className={cn('space-y-4', SURFACE_CLASSES[surface], className)}
    >
      {(title || description || action) && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1 min-w-0">
            {title && (
              <h2 className="font-display text-[22px] font-semibold leading-snug text-ink">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-sm text-ink-2 max-w-[64ch]">{description}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function ShellGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-12 gap-6', className)}>
      {children}
    </div>
  );
}

export interface PageShellProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  breadcrumb?: Array<{ label: string; href?: string }>;
  children: React.ReactNode;
  width?: string;
  className?: string;
  withChrome?: boolean;
  columns?: 1 | 12;
}

export function PageShell({
  title,
  subtitle,
  action,
  breadcrumb,
  children,
  width = 'max-w-[1200px]',
  className,
  withChrome = true,
  columns = 1,
}: PageShellProps) {
  const pathname = usePathname();
  const { announce } = useClarTheme();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const lastAnnouncedPath = useRef<string | null>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    if (
      lastAnnouncedPath.current !== null &&
      lastAnnouncedPath.current !== pathname
    ) {
      announce(`${title} page`);
    }
    lastAnnouncedPath.current = pathname;
  }, [pathname, title, announce]);

  return (
    <div className={withChrome ? 'min-h-screen flex flex-col' : undefined}>
      {withChrome && <TopBar pageTitle={title} />}

      <div
        className={cn(
          'flex-1 flex flex-col',
          withChrome && 'lg:pl-[68px]'
        )}
      >
        <main
          id="main"
          className={cn(
            'relative z-10 flex-1 mx-auto w-full px-4 sm:px-6 lg:px-8 pt-8 md:pt-10 pb-24 md:pb-12',
            width,
            className
          )}
        >
          <PageHeader
            title={title}
            subtitle={subtitle}
            action={action}
            breadcrumb={breadcrumb}
            headingRef={headingRef}
          />

          <div
            className={
              columns === 12
                ? 'grid grid-cols-1 md:grid-cols-12 gap-6'
                : 'space-y-8'
            }
          >
            {children}
          </div>
        </main>

        {withChrome && (
          <footer className="relative z-10 border-t border-line bg-panel/60 pb-24 md:pb-6">
            <div
              className={cn(
                'mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-3',
                width
              )}
            >
              <div className="flex items-center gap-3">
                <span className="font-display font-bold text-ink">CLAR</span>
                <span>Think before you spend</span>
              </div>
              <nav
                aria-label="Footer navigation"
                className="flex flex-wrap items-center justify-center gap-4"
              >
                <Link
                  href="/settings"
                  className="min-h-[32px] inline-flex items-center hover:text-ink transition-colors rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  Settings and privacy
                </Link>
                <Link
                  href="/data-sources"
                  className="min-h-[32px] inline-flex items-center hover:text-ink transition-colors rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  Data sources
                </Link>
                <Link
                  href="/sandbox"
                  className="min-h-[32px] inline-flex items-center hover:text-ink transition-colors rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  Practice mode
                </Link>
                <Link
                  href="/onboarding"
                  className="min-h-[32px] inline-flex items-center hover:text-ink transition-colors rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  Setup guide
                </Link>
              </nav>
            </div>
          </footer>
        )}
      </div>

      {withChrome && <BottomBar />}
    </div>
  );
}
