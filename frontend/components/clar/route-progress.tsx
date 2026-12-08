'use client';

import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import { useFxConfig } from '@/lib/motion';

export function RouteProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { fx } = useFxConfig();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    let showTimer: number | null = null;
    let hideTimer: number | null = null;

    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      if (href === window.location.pathname) return;

      if (showTimer) window.clearTimeout(showTimer);
      if (hideTimer) window.clearTimeout(hideTimer);

      showTimer = window.setTimeout(() => {
        setVisible(true);
        hideTimer = window.setTimeout(() => setVisible(false), 3500);
      }, 150);
    };

    document.addEventListener('click', handleClick);
    return () => {
      document.removeEventListener('click', handleClick);
      if (showTimer) window.clearTimeout(showTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      data-slot="route-progress"
      className="pointer-events-none fixed top-0 inset-x-0 z-50 h-[3px] overflow-hidden bg-transparent"
    >
      <motion.div
        initial={fx === 'off' ? { scaleX: 0.72 } : { scaleX: 0.12 }}
        animate={{ scaleX: 0.88 }}
        transition={
          fx === 'off'
            ? { duration: 0 }
            : { duration: 1.6, ease: [0.16, 1, 0.3, 1] }
        }
        style={{
          transformOrigin: 'left center',
          background: 'var(--grad)',
        }}
        className="relative h-full w-full"
      >
        {fx === 'full' && (
          <span
            aria-hidden="true"
            className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-[var(--brand-c)] shadow-[0_0_8px_var(--brand-b)]"
          />
        )}
      </motion.div>
    </div>
  );
}
