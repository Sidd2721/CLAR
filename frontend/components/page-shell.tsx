'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { cn } from '@/lib/utils';

export function Reveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 1, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={className}
    >
      {children}
    </motion.div>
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
}

export function PageShell({
  title,
  subtitle,
  action,
  breadcrumb,
  children,
  width = 'max-w-[1120px]',
  className,
  withChrome = true,
}: PageShellProps) {
  const pathname = usePathname();
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className={withChrome ? 'min-h-screen flex flex-col' : undefined}>
      {withChrome && <TopBar />}

      <main
        id="main"
        className={cn(
          'relative z-10 flex-1 mx-auto w-full px-4 sm:px-6 md:px-8 pt-8 md:pt-10 pb-28 md:pb-16',
          width,
          className
        )}
      >
        <header className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            {breadcrumb && breadcrumb.length > 0 && (
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink-3">
                {breadcrumb.map((item, idx) => (
                  <React.Fragment key={item.label}>
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                    {item.href ? (
                      <Link href={item.href} className="hover:text-ink transition-colors">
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
              className="font-display text-[34px] md:text-[48px] font-bold leading-[1.05] text-ink outline-none"
            >
              {title}
            </h1>
            {subtitle && (
              <p className="max-w-[65ch] text-base text-ink-2 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>

        <div className="space-y-6">{children}</div>
      </main>

      {withChrome && <BottomBar />}
    </div>
  );
}
