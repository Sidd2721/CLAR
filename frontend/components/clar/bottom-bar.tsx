'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { Lock } from 'lucide-react';
import {
  GUEST_BOTTOM_NAV_ITEMS,
  MORE_NAV_ITEMS,
  MoreNavSheet,
  PRIMARY_NAV_ITEMS,
} from './top-bar';
import { useSupportsGoo } from './liquid-goo';
import { useSession } from '@/contexts/SessionContext';
import { getToken } from '@/lib/api/client';
import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export { MORE_NAV_ITEMS, MoreNavSheet };

interface MobileTabRect {
  left: number;
  width: number;
  top: number;
  height: number;
}

let lastMobileTabRect: MobileTabRect | null = null;

export function BottomBar() {
  const pathname = usePathname();
  const { fx, isFull } = useFxConfig();
  const supportsGoo = useSupportsGoo();
  const { isSignedIn } = useSession();

  const [mounted, setMounted] = useState(false);
  const [activeRect, setActiveRect] = useState<MobileTabRect | null>(
    () => lastMobileTabRect
  );
  const [ripple, setRipple] = useState<{
    href: string;
    id: number;
    x: number;
    y: number;
  } | null>(null);
  const rippleSeqRef = useRef(0);
  const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLoggedIn = isSignedIn || Boolean(mounted && getToken());
  const items = isLoggedIn ? PRIMARY_NAV_ITEMS : GUEST_BOTTOM_NAV_ITEMS;

  const isTabActive = useCallback(
    (href: string) =>
      pathname === href ||
      (href === '/check' && pathname === '/app') ||
      (href === '/overview' && pathname === '/dashboard'),
    [pathname]
  );

  const activeNonCheckHref =
    items.find((item) => item.href !== '/check' && isTabActive(item.href))
      ?.href ?? null;

  const measureActive = useCallback(() => {
    if (!activeNonCheckHref) {
      lastMobileTabRect = null;
      setActiveRect(null);
      return;
    }
    const el = tabRefs.current[activeNonCheckHref];
    if (!el || el.offsetWidth <= 0) return;
    const nextRect: MobileTabRect = {
      left: el.offsetLeft,
      width: el.offsetWidth,
      top: el.offsetTop,
      height: el.offsetHeight,
    };
    lastMobileTabRect = nextRect;
    setActiveRect(nextRect);
  }, [activeNonCheckHref]);

  useLayoutEffect(() => {
    measureActive();
  }, [measureActive, isLoggedIn, mounted]);

  useEffect(() => {
    window.addEventListener('resize', measureActive, { passive: true });
    return () => window.removeEventListener('resize', measureActive);
  }, [measureActive]);

  const handlePress = (href: string, e: ReactPointerEvent<HTMLAnchorElement>) => {
    if (fx === 'off') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const id = ++rippleSeqRef.current;
    setRipple({
      href,
      id,
      x: Math.round(e.clientX - rect.left),
      y: Math.round(e.clientY - rect.top),
    });
    window.setTimeout(() => {
      setRipple((prev) => (prev?.id === id ? null : prev));
    }, 420);
  };

  const indicatorTransition = getMotionTransition('liquid', fx);
  const trailTransition = isFull
    ? { type: 'spring' as const, stiffness: 112, damping: 16, mass: 1.25 }
    : indicatorTransition;
  const useGooNav = supportsGoo && isFull;

  return (
    <nav
      aria-label="Mobile navigation"
      className="clar-translucent-bar glass md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line border-x-0 border-b-0 rounded-none pb-[env(safe-area-inset-bottom)]"
    >
      <div className="relative px-1.5 py-1.5">
        {/* Filtered liquid indicator layer (never contains text or icons) */}
        {activeRect && (
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 overflow-visible',
              useGooNav && 'clar-goo-nav'
            )}
          >
            {isFull && (
              <motion.span
                initial={false}
                animate={{
                  x: activeRect.left + Math.max(4, activeRect.width * 0.25),
                  y: activeRect.top + 8,
                  width: Math.max(18, activeRect.width * 0.5),
                  height: Math.max(20, activeRect.height - 16),
                }}
                transition={trailTransition}
                className="absolute top-0 left-0 rounded-full bg-[var(--brand-b)]/35"
              />
            )}
            <motion.span
              initial={false}
              animate={{
                x: activeRect.left,
                y: activeRect.top,
                width: activeRect.width,
                height: activeRect.height,
              }}
              transition={indicatorTransition}
              className="absolute top-0 left-0 rounded-[12px] bg-[var(--brand-50)] border border-[var(--brand-btn)]/25"
            />
          </div>
        )}

        {/* Unfiltered interactive layer above */}
        <div className="relative z-10 grid grid-cols-5 gap-1 items-end">
          {items.map(({ href, shortLabel, label, icon: Icon, requiresAuth }) => {
            const active = isTabActive(href);
            const isCheck = href === '/check';
            const locked = Boolean(!isLoggedIn && requiresAuth);
            const activeRipple = ripple?.href === href ? ripple : null;

            return (
              <Link
                key={href}
                ref={(node) => {
                  tabRefs.current[href] = node;
                }}
                href={href}
                data-spot=""
                onPointerDown={(e) => handlePress(href, e)}
                aria-current={active ? 'page' : undefined}
                aria-label={locked ? `${label}, needs sign-in` : label}
                className={cn(
                  'relative overflow-hidden flex flex-col items-center justify-center gap-0.5 min-h-[48px] min-w-[44px] px-1 py-1 rounded-[12px] text-[11px] font-medium transition-[color,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                  isCheck
                    ? 'min-h-[52px] -translate-y-1.5 rounded-[14px] text-white shadow-md hover:-translate-y-2 motion-reduce:hover:-translate-y-1.5 active:translate-y-0 font-semibold'
                    : active
                      ? 'text-ink font-semibold'
                      : locked
                        ? 'text-ink-3 hover:text-ink'
                        : 'text-ink-2 hover:text-ink'
                )}
                style={isCheck ? { background: 'var(--grad)' } : undefined}
              >
                {activeRipple && (
                  <motion.span
                    key={activeRipple.id}
                    aria-hidden="true"
                    initial={{ scale: 0, opacity: 0.45 }}
                    animate={{ scale: 2.6, opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute h-10 w-10 rounded-full bg-white/30"
                    style={{ left: activeRipple.x - 20, top: activeRipple.y - 20 }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center justify-center">
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      active && !isCheck && 'text-[var(--brand-text)]'
                    )}
                    aria-hidden="true"
                  />
                  {locked && (
                    <Lock
                      className="h-2.5 w-2.5 absolute -top-1 -right-2.5 opacity-80"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="relative z-10 leading-none whitespace-nowrap">
                  {shortLabel || label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
