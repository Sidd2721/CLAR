'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  BarChart3,
  ChevronDown,
  Compass,
  Database,
  FlaskConical,
  History,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  MoreHorizontal,
  PlusCircle,
  Settings,
  Target,
} from 'lucide-react';
import { LiquidButton } from '@/components/clar/liquid-button';
import { useSupportsGoo } from '@/components/clar/liquid-goo';
import { ThemeDial } from '@/components/clar/theme-dial';
import { useClarTheme } from '@/components/providers';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useSession } from '@/contexts/SessionContext';
import { getToken, logoutUser } from '@/lib/api/client';
import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface TopBarProps {
  showLogout?: boolean;
  onLogout?: () => void;
  pageTitle?: string;
  showPrimaryAction?: boolean;
}

export interface NavItem {
  href: string;
  label: string;
  shortLabel?: string;
  icon: typeof LayoutGrid;
  requiresAuth?: boolean;
}

export const DESKTOP_NAV_ITEMS: NavItem[] = [
  { href: '/overview', label: 'Overview', icon: LayoutGrid },
  { href: '/goals', label: 'Goals', icon: Target },
  { href: '/insights', label: 'Insights', icon: BarChart3 },
  { href: '/sandbox', label: 'Practice', icon: FlaskConical },
];

export const GUEST_DESKTOP_NAV_ITEMS: NavItem[] = [
  { href: '/check', label: 'Check', icon: PlusCircle },
  { href: '/sandbox', label: 'Practice', icon: FlaskConical },
  { href: '/overview', label: 'Overview', icon: LayoutGrid, requiresAuth: true },
  { href: '/goals', label: 'Goals', icon: Target, requiresAuth: true },
  { href: '/insights', label: 'Insights', icon: BarChart3, requiresAuth: true },
];

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { href: '/overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutGrid },
  { href: '/goals', label: 'Goals', shortLabel: 'Goals', icon: Target },
  { href: '/check', label: 'Check a spend', shortLabel: 'Check', icon: PlusCircle },
  { href: '/insights', label: 'Insights', shortLabel: 'Insights', icon: BarChart3 },
  { href: '/sandbox', label: 'Practice', shortLabel: 'Practice', icon: FlaskConical },
];

export const GUEST_BOTTOM_NAV_ITEMS: NavItem[] = [
  { href: '/check', label: 'Check a spend', shortLabel: 'Check', icon: PlusCircle },
  { href: '/sandbox', label: 'Practice', shortLabel: 'Practice', icon: FlaskConical },
  { href: '/overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutGrid, requiresAuth: true },
  { href: '/goals', label: 'Goals', shortLabel: 'Goals', icon: Target, requiresAuth: true },
  { href: '/insights', label: 'Insights', shortLabel: 'Insights', icon: BarChart3, requiresAuth: true },
];

export const MORE_NAV_ITEMS: NavItem[] = [
  { href: '/history', label: 'History', icon: History },
  { href: '/settings', label: 'Settings and privacy', icon: Settings },
  { href: '/data-sources', label: 'Data sources', icon: Database },
  { href: '/onboarding', label: 'Setup guide', icon: Compass },
];

const RAIL_SECONDARY_ITEMS: NavItem[] = [
  { href: '/history', label: 'History', icon: History },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/data-sources', label: 'Data sources', icon: Database },
];

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || 'CL').trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

interface IndicatorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

let lastTabletRect: IndicatorRect | null = null;
let lastRailRect: IndicatorRect | null = null;

function useClickRipples(enabled: boolean) {
  const [ripples, setRipples] = useState<Record<string, ClickRipple | null>>({});
  const seqRef = useRef(0);

  const triggerRipple = useCallback(
    (key: string, e: ReactPointerEvent<HTMLElement>) => {
      if (!enabled) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.round(e.clientX - rect.left);
      const y = Math.round(e.clientY - rect.top);
      const id = ++seqRef.current;
      setRipples((prev) => ({ ...prev, [key]: { id, x, y } }));
      window.setTimeout(() => {
        setRipples((prev) => (prev[key]?.id === id ? { ...prev, [key]: null } : prev));
      }, 420);
    },
    [enabled]
  );

  return { ripples, triggerRipple };
}

export function MoreNavSheet({
  isLoggedIn,
  onSignOut,
}: {
  isLoggedIn: boolean;
  onSignOut?: () => void;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          data-spot=""
          aria-label="More destinations"
          aria-expanded={open}
          title="More destinations"
          className="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2 rounded-[12px] border border-line bg-panel/80 hover:bg-sunken/80 text-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="glass-tier-a rounded-t-[24px] border-t border-line pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-w-lg mx-auto"
      >
        <SheetHeader className="pb-2">
          <SheetTitle className="font-display text-lg font-semibold text-ink">
            More in CLAR
          </SheetTitle>
          <SheetDescription className="text-sm text-ink-2">
            History, settings, reference benchmarks, and setup guide.
          </SheetDescription>
        </SheetHeader>
        <nav aria-label="Secondary navigation" className="px-4 pb-2 space-y-1.5">
          {MORE_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                data-spot=""
                aria-current={active ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-3 min-h-[48px] px-3.5 rounded-[14px] text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                  active
                    ? 'bg-[var(--brand-50)] text-ink font-semibold border border-[var(--brand-btn)]/30'
                    : 'text-ink-2 hover:text-ink hover:bg-sunken/80'
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    active ? 'text-[var(--brand-text)]' : 'text-ink-3'
                  )}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </Link>
            );
          })}
          {isLoggedIn && onSignOut && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              className="w-full flex items-center gap-3 min-h-[48px] px-3.5 rounded-[14px] text-sm font-medium text-ink-2 hover:text-ink hover:bg-sunken/80 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              <LogOut className="h-4 w-4 text-ink-3 shrink-0" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

export function TopBar({
  showLogout,
  onLogout,
  pageTitle,
  showPrimaryAction = true,
}: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { resolvedMode } = useClarTheme();
  const { fx, isFull } = useFxConfig();
  const supportsGoo = useSupportsGoo();
  const { isSignedIn, user, signOut, refreshAuth } = useSession();

  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [railExpanded, setRailExpanded] = useState(false);

  const [tabletRect, setTabletRect] = useState<IndicatorRect | null>(
    () => lastTabletRect
  );
  const [railRect, setRailRect] = useState<IndicatorRect | null>(
    () => lastRailRect
  );

  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const tabletRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const railRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const { ripples, triggerRipple } = useClickRipples(fx !== 'off');

  const isLoggedIn = showLogout ?? (isSignedIn || Boolean(mounted && getToken()));
  const tabletItems = isLoggedIn ? DESKTOP_NAV_ITEMS : GUEST_DESKTOP_NAV_ITEMS;

  const railPrimaryItems = useMemo<NavItem[]>(() => {
    if (isLoggedIn) {
      return [
        { href: '/check', label: 'Check a spend', icon: PlusCircle },
        ...DESKTOP_NAV_ITEMS,
      ];
    }
    return GUEST_DESKTOP_NAV_ITEMS;
  }, [isLoggedIn]);

  const allRailItems = useMemo(
    () => [...railPrimaryItems, ...RAIL_SECONDARY_ITEMS],
    [railPrimaryItems]
  );

  const isTabActive = useCallback(
    (href: string) =>
      pathname === href ||
      (href === '/check' && pathname === '/app') ||
      (href === '/overview' && pathname === '/dashboard') ||
      (href === '/history' && pathname.startsWith('/history/')),
    [pathname]
  );

  const activeTabletHref =
    tabletItems.find((item) => isTabActive(item.href))?.href ?? null;
  const activeRailHref =
    allRailItems.find((item) => isTabActive(item.href))?.href ?? null;

  const measureTablet = useCallback(() => {
    if (!activeTabletHref) {
      lastTabletRect = null;
      setTabletRect(null);
      return;
    }
    const el = tabletRefs.current[activeTabletHref];
    if (!el || el.offsetWidth <= 0) return;
    const next: IndicatorRect = {
      x: el.offsetLeft,
      y: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
    };
    lastTabletRect = next;
    setTabletRect(next);
  }, [activeTabletHref]);

  const measureRail = useCallback(() => {
    if (!activeRailHref) {
      lastRailRect = null;
      setRailRect(null);
      return;
    }
    const el = railRefs.current[activeRailHref];
    if (!el || el.offsetHeight <= 0) return;
    const next: IndicatorRect = {
      x: el.offsetLeft,
      y: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
    };
    lastRailRect = next;
    setRailRect(next);
  }, [activeRailHref]);

  useLayoutEffect(() => {
    measureTablet();
    measureRail();
  }, [measureTablet, measureRail, isLoggedIn, mounted, railExpanded]);

  useEffect(() => {
    const onResize = () => {
      measureTablet();
      measureRail();
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [measureTablet, measureRail]);

  useEffect(() => {
    setMounted(true);
    void refreshAuth();
    setMenuOpen(false);
  }, [pathname, refreshAuth]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!mounted) return;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    const canvasColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--canvas')
      .trim();
    meta.setAttribute(
      'content',
      canvasColor || (resolvedMode === 'dark' ? '#060A17' : '#F5F7FB')
    );
  }, [mounted, resolvedMode]);

  const handleLogout = useCallback(() => {
    setMenuOpen(false);
    if (onLogout) {
      onLogout();
    } else {
      void logoutUser();
      signOut();
      queryClient.clear();
    }
    router.push('/login');
  }, [onLogout, signOut, queryClient, router]);

  const isCheckActive = pathname === '/check' || pathname === '/app';
  const isLoginRoute = pathname === '/login' || pathname === '/local-auth';
  const shouldShowHeaderCta = showPrimaryAction && !isCheckActive && !isLoginRoute;

  const indicatorTransition = getMotionTransition('liquid', fx);
  const trailTransition =
    isFull
      ? { type: 'spring' as const, stiffness: 112, damping: 16, mass: 1.25 }
      : indicatorTransition;
  const useGooNav = supportsGoo && isFull;

  return (
    <>
      <header
        className={cn(
          'clar-translucent-bar glass sticky top-0 z-40 h-[68px] transition-[border-color,box-shadow] duration-150 border-x-0 border-t-0 rounded-none',
          scrolled
            ? 'border-b border-line shadow-[var(--shadow-sm)]'
            : 'border-b border-transparent'
        )}
      >
        <div className="max-w-[1200px] mx-auto px-3 sm:px-5 lg:px-8 h-full flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-2 sm:gap-2.5 min-h-[44px] px-1 rounded-[12px] text-ink hover:opacity-90 shrink-0 transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              <span
                aria-hidden="true"
                className="w-8 h-8 rounded-[10px] text-white inline-flex items-center justify-center font-display font-bold text-sm shadow-xs shrink-0"
                style={{ background: 'var(--grad)' }}
              >
                ||
              </span>
              <span className="font-display text-base sm:text-lg font-bold tracking-tight">
                CLAR
              </span>
            </Link>

            {pageTitle && (
              <span className="hidden lg:inline-flex items-center gap-3 text-sm font-medium text-ink-2 truncate">
                <span className="h-4 w-px bg-line shrink-0" aria-hidden="true" />
                <span className="truncate">{pageTitle}</span>
              </span>
            )}

            {/* Tablet horizontal liquid navigation (768px - 1023px) */}
            <nav
              aria-label="Tablet navigation"
              className="relative hidden md:flex lg:hidden items-center gap-0.5 ml-1"
            >
              {/* Filtered liquid indicator layer (no text inside) */}
              {tabletRect && (
                <span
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
                        x: tabletRect.x + Math.max(4, tabletRect.width * 0.25),
                        y: tabletRect.y + 8,
                        width: Math.max(20, tabletRect.width * 0.5),
                        height: Math.max(20, tabletRect.height - 16),
                      }}
                      transition={trailTransition}
                      className="absolute top-0 left-0 rounded-full bg-[var(--brand-b)]/35"
                    />
                  )}
                  <motion.span
                    initial={false}
                    animate={{
                      x: tabletRect.x,
                      y: tabletRect.y,
                      width: tabletRect.width,
                      height: tabletRect.height,
                    }}
                    transition={indicatorTransition}
                    className="absolute top-0 left-0 rounded-[12px] bg-[var(--brand-50)] border border-[var(--brand-btn)]/25 shadow-[0_2px_10px_-4px_color-mix(in_oklab,var(--brand)_35%,transparent)]"
                  />
                </span>
              )}

              {/* Unfiltered interactive labels above */}
              <div className="relative z-10 flex items-center gap-0.5">
                {tabletItems.map(({ href, label, requiresAuth }) => {
                  const active = isTabActive(href);
                  const locked = Boolean(!isLoggedIn && requiresAuth);
                  const ripple = ripples[`tablet:${href}`];
                  return (
                    <Link
                      key={href}
                      ref={(node) => {
                        tabletRefs.current[href] = node;
                      }}
                      href={href}
                      data-spot=""
                      onPointerDown={(e) => triggerRipple(`tablet:${href}`, e)}
                      aria-current={active ? 'page' : undefined}
                      aria-label={locked ? `${label}, needs sign-in` : label}
                      className={cn(
                        'relative overflow-hidden inline-flex items-center gap-1.5 min-h-[44px] px-2.5 rounded-[12px] text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                        active
                          ? 'text-ink font-semibold'
                          : locked
                            ? 'text-ink-3 hover:text-ink'
                            : 'text-ink-2 hover:text-ink'
                      )}
                    >
                      {ripple && (
                        <motion.span
                          key={ripple.id}
                          aria-hidden="true"
                          initial={{ scale: 0, opacity: 0.45 }}
                          animate={{ scale: 2.8, opacity: 0 }}
                          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute h-10 w-10 rounded-full bg-[var(--brand-b)]/30"
                          style={{ left: ripple.x - 20, top: ripple.y - 20 }}
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                      {locked && (
                        <Lock className="relative z-10 h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {shouldShowHeaderCta && (
              <LiquidButton
                asChild
                size="default"
                className="hidden sm:inline-flex min-h-[44px] px-3.5 lg:px-4 rounded-[12px] text-sm font-semibold whitespace-nowrap"
              >
                <Link href="/check">
                  <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Check a spend</span>
                </Link>
              </LiquidButton>
            )}

            <MoreNavSheet isLoggedIn={isLoggedIn} onSignOut={handleLogout} />

            <ThemeDial />

            {isLoggedIn ? (
              (() => {
                const accountLabel = user?.is_guest
                  ? 'Guest'
                  : user?.name || user?.email?.split('@')[0] || 'Account';
                return (
              <div className="relative" ref={menuRef}>
                <Button
                  ref={menuButtonRef}
                  type="button"
                  variant="outline"
                  size="default"
                  data-spot=""
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="min-h-[44px] px-2 sm:px-2.5 rounded-[12px] bg-panel/85 border-line gap-1.5 sm:gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--brand-btn)] text-[var(--btn-text)] text-[11px] font-semibold shrink-0"
                  >
                    {getInitials(user?.name, user?.email)}
                  </span>
                  <span className="hidden sm:inline text-xs font-medium max-w-[104px] truncate text-ink">
                    {accountLabel}
                  </span>
                  <span className="sr-only">account menu</span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-3 shrink-0" aria-hidden="true" />
                </Button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Account navigation"
                    className="glass-tier-a absolute right-0 mt-2 w-56 rounded-[16px] border border-line shadow-[var(--shadow-lg)] p-1.5 space-y-0.5 z-50"
                  >
                    {(user?.email || user?.is_guest) && (
                      <div className="px-3 py-2 border-b border-line mb-1">
                        <p className="text-xs font-medium text-ink truncate">
                          {user?.is_guest
                            ? 'Guest session'
                            : user?.name || 'Signed in'}
                        </p>
                        {user?.email && (
                          <p className="text-xs text-ink-3 truncate">
                            {user.email}
                          </p>
                        )}
                      </div>
                    )}

                    <Link
                      role="menuitem"
                      href="/history"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-[10px] text-sm text-ink hover:bg-sunken/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      <History className="h-4 w-4 text-ink-3" aria-hidden="true" />
                      History
                    </Link>
                    <Link
                      role="menuitem"
                      href="/settings"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-[10px] text-sm text-ink hover:bg-sunken/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      <Settings className="h-4 w-4 text-ink-3" aria-hidden="true" />
                      Settings and privacy
                    </Link>
                    <Link
                      role="menuitem"
                      href="/data-sources"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-[10px] text-sm text-ink hover:bg-sunken/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      <Database className="h-4 w-4 text-ink-3" aria-hidden="true" />
                      Data sources
                    </Link>
                    <div className="border-t border-line my-1" />
                    <button
                      role="menuitem"
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 min-h-[44px] px-3 rounded-[10px] text-sm text-ink hover:bg-sunken/80 transition-colors text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      <LogOut className="h-4 w-4 text-ink-3" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
                );
              })()
            ) : (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="min-h-[44px] px-2.5 sm:px-3.5 rounded-[12px] text-xs sm:text-sm bg-panel/85 border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <Link href="/login">
                  <LogIn className="h-4 w-4 sm:mr-1.5 shrink-0" aria-hidden="true" />
                  <span className="hidden xs:inline sm:inline">Sign in</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Desktop Left Liquid Navigation Rail (>= 1024px) */}
      <nav
        aria-label="Primary navigation"
        data-expanded={railExpanded ? 'true' : 'false'}
        onPointerEnter={() => setRailExpanded(true)}
        onPointerLeave={() => setRailExpanded(false)}
        onFocusCapture={() => setRailExpanded(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setRailExpanded(false);
          }
        }}
        className={cn(
          'hidden lg:flex flex-col fixed left-0 top-[68px] bottom-0 z-30 py-4 px-2 select-none',
          railExpanded ? 'w-[224px]' : 'w-[68px]'
        )}
      >
        {/* GPU-composited expanding glass backdrop (never shifts main layout) */}
        <span
          aria-hidden="true"
          className={cn(
            'glass-tier-a pointer-events-none absolute inset-y-2 left-2 w-[212px] rounded-[20px] origin-left transition-transform duration-200 ease-[var(--ease-expressive)]',
            railExpanded
              ? 'scale-x-100 shadow-[var(--shadow-lg)]'
              : 'scale-x-[0.264] shadow-[var(--shadow-sm)]'
          )}
        />

        <div className="relative flex-1 flex flex-col justify-between py-2 px-1">
          {/* Filtered liquid indicator layer for rail (never wraps text/icons) */}
          {railRect && (
            <span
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
                    x: railRect.x + 8,
                    y: railRect.y + 8,
                    width: Math.max(24, railRect.width - 16),
                    height: Math.max(24, railRect.height - 16),
                  }}
                  transition={trailTransition}
                  className="absolute top-0 left-0 rounded-full bg-[var(--brand-b)]/35"
                />
              )}
              <motion.span
                initial={false}
                animate={{
                  x: railRect.x,
                  y: railRect.y,
                  width: railRect.width,
                  height: railRect.height,
                }}
                transition={indicatorTransition}
                className="absolute top-0 left-0 rounded-[14px] bg-[var(--brand-50)] border border-[var(--brand-btn)]/30 shadow-[0_4px_14px_-6px_color-mix(in_oklab,var(--brand)_40%,transparent)]"
              />
            </span>
          )}

          {/* Unfiltered primary items */}
          <div className="relative z-10 flex flex-col gap-1.5">
            {railPrimaryItems.map(({ href, label, icon: Icon, requiresAuth }) => {
              const active = isTabActive(href);
              const locked = Boolean(!isLoggedIn && requiresAuth);
              const ripple = ripples[`rail:${href}`];
              return (
                <Link
                  key={href}
                  ref={(node) => {
                    railRefs.current[href] = node;
                  }}
                  href={href}
                  data-spot=""
                  onPointerDown={(e) => triggerRipple(`rail:${href}`, e)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={locked ? `${label}, needs sign-in` : label}
                  title={!railExpanded ? label : undefined}
                  className={cn(
                    'relative overflow-hidden flex items-center gap-3 min-h-[44px] rounded-[14px] px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                    active
                      ? 'text-ink font-semibold'
                      : locked
                        ? 'text-ink-3 hover:text-ink'
                        : 'text-ink-2 hover:text-ink'
                  )}
                >
                  {ripple && (
                    <motion.span
                      key={ripple.id}
                      aria-hidden="true"
                      initial={{ scale: 0, opacity: 0.45 }}
                      animate={{ scale: 3, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute h-10 w-10 rounded-full bg-[var(--brand-b)]/30"
                      style={{ left: ripple.x - 20, top: ripple.y - 20 }}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center justify-center w-5 h-5 shrink-0">
                    <Icon
                      className={cn(
                        'h-4.5 w-4.5 shrink-0',
                        active ? 'text-[var(--brand-text)]' : 'text-current'
                      )}
                      aria-hidden="true"
                    />
                    {locked && (
                      <Lock
                        className="h-2.5 w-2.5 absolute -top-1 -right-1.5 opacity-80"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <span
                    className={cn(
                      'relative z-10 whitespace-nowrap transition-opacity duration-150',
                      railExpanded
                        ? 'opacity-100 w-auto'
                        : 'opacity-0 w-0 overflow-hidden'
                    )}
                  >
                    {label}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Unfiltered secondary utility items */}
          <div className="relative z-10 flex flex-col gap-1 pt-3 border-t border-line/70">
            {RAIL_SECONDARY_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = isTabActive(href);
              const ripple = ripples[`rail:${href}`];
              return (
                <Link
                  key={href}
                  ref={(node) => {
                    railRefs.current[href] = node;
                  }}
                  href={href}
                  data-spot=""
                  onPointerDown={(e) => triggerRipple(`rail:${href}`, e)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={label}
                  title={!railExpanded ? label : undefined}
                  className={cn(
                    'relative overflow-hidden flex items-center gap-3 min-h-[44px] rounded-[14px] px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                    active
                      ? 'text-ink font-semibold'
                      : 'text-ink-2 hover:text-ink'
                  )}
                >
                  {ripple && (
                    <motion.span
                      key={ripple.id}
                      aria-hidden="true"
                      initial={{ scale: 0, opacity: 0.45 }}
                      animate={{ scale: 3, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute h-10 w-10 rounded-full bg-[var(--brand-b)]/30"
                      style={{ left: ripple.x - 20, top: ripple.y - 20 }}
                    />
                  )}
                  <Icon
                    className={cn(
                      'relative z-10 h-4.5 w-4.5 shrink-0',
                      active ? 'text-[var(--brand-text)]' : 'text-ink-3'
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      'relative z-10 whitespace-nowrap transition-opacity duration-150',
                      railExpanded
                        ? 'opacity-100 w-auto'
                        : 'opacity-0 w-0 overflow-hidden'
                    )}
                  >
                    {label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
