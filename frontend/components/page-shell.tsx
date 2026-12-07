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
          className="font-display text-[32px] md:text-[44px] font-bold leading-[1.08] text-ink outline-none"
        >
          {title}
        </h1>
        {subtitle && (
          <p className="max-w-[60ch] text-base text-ink-2 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export interface SectionProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export function Section({
  title,
  description,
  action,
  children,
  className,
  id,
}: SectionProps) {
  return (
    <section id={id} aria-label={title} className={cn('space-y-4', className)}>
      {(title || description || action) && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1 min-w-0">
            {title && (
              <h2 className="font-display text-[22px] font-semibold leading-snug text-ink">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-sm text-ink-2 max-w-[60ch]">{description}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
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
          'relative z-10 flex-1 mx-auto w-full px-5 md:px-8 pt-10 pb-28 md:pb-16',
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

        <div className="space-y-8">{children}</div>
      </main>

      {withChrome && <BottomBar />}
    </div>
  );
}
