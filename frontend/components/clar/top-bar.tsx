'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useQueryClient } from '@tanstack/react-query';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { spring } from '@/lib/motion';
import {
  LogOut,
  LogIn,
  Lock,
  Sun,
  Moon,
  PlusCircle,
  LayoutGrid,
  Target,
  BarChart3,
  FlaskConical,
  History,
  Settings,
  Database,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSession } from '@/contexts/SessionContext';
import { getToken, logoutUser } from '@/lib/api/client';

export interface TopBarProps {
  showLogout?: boolean;
  onLogout?: () => void;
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

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || 'CL').trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function TopBar({ showLogout, onLogout }: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { resolvedTheme, setTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const { isSignedIn, user, signOut, refreshAuth } = useSession();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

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
      if (e.key === 'Escape') setMenuOpen(false);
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
    const color = resolvedTheme === 'dark' ? '#060A17' : '#F5F7FB';
    if (meta) {
      meta.setAttribute('content', color);
    }
  }, [mounted, resolvedTheme]);

  const isLoggedIn = showLogout ?? (isSignedIn || Boolean(mounted && getToken()));

  const handleLogout = () => {
    setMenuOpen(false);
    if (onLogout) {
      onLogout();
    } else {
      void logoutUser();
      signOut();
      queryClient.clear();
    }
    router.push('/login');
  };

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition || prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    const x = e.clientX || window.innerWidth - 48;
    const y = e.clientY || 32;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      setTheme(nextTheme);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 320,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // View Transition animation skipped cleanly
      });
  };

  const isCheckActive = pathname === '/check' || pathname === '/app';

  return (
    <header
      className={cn(
        'clar-translucent-bar glass sticky top-0 z-40 h-[68px] transition-[border-color,box-shadow] duration-150 border-x-0 border-t-0 rounded-none',
        scrolled ? 'border-b border-line shadow-[var(--shadow-sm)]' : 'border-b border-transparent'
      )}
    >
      <div className="max-w-[1120px] mx-auto px-5 md:px-8 h-full flex items-center justify-between gap-3 lg:gap-4">
        <div className="flex items-center gap-3 lg:gap-6 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 min-h-[44px] px-1 rounded-[12px] text-ink hover:opacity-90 shrink-0 transition-opacity duration-150"
          >
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-[12px] text-white inline-flex items-center justify-center font-display font-bold text-sm shadow-sm"
              style={{ background: 'var(--grad)' }}
            >
              ||
            </span>
            <span className="font-display text-lg font-bold tracking-tight">
              CLAR
            </span>
          </Link>

          <LayoutGroup id="clar-desktop-nav">
            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1 lg:gap-1.5">
              {(isLoggedIn ? DESKTOP_NAV_ITEMS : GUEST_DESKTOP_NAV_ITEMS).map(
                ({ href, label, requiresAuth }) => {
                  const active =
                    pathname === href ||
                    (href === '/check' && pathname === '/app') ||
                    (href === '/overview' && pathname === '/dashboard');
                  const locked = Boolean(!isLoggedIn && requiresAuth);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      aria-label={locked ? `${label}, needs sign-in` : undefined}
                      title={locked ? `${label} (preview — sign in for your data)` : undefined}
                      className={cn(
                        'relative inline-flex items-center gap-1.5 min-h-[44px] px-3 lg:px-3.5 rounded-[12px] text-sm font-medium transition-colors duration-150 whitespace-nowrap',
                        active
                          ? 'text-ink font-semibold'
                          : locked
                            ? 'text-ink-3 hover:text-ink'
                            : 'text-ink-2 hover:text-ink'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId={prefersReducedMotion ? undefined : 'clar-nav-pill'}
                          transition={spring.liquid}
                          className="absolute inset-0 -z-10 rounded-[12px] bg-[var(--brand-50)]/65"
                          aria-hidden="true"
                        />
                      )}
                      <span>{label}</span>
                      {locked && (
                        <Lock className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                      )}
                      {active && (
                        <motion.span
                          layoutId={prefersReducedMotion ? undefined : 'clar-nav-underline'}
                          transition={spring.liquid}
                          className="absolute bottom-1.5 left-3 right-3 h-[2px] rounded-full"
                          style={{ background: 'var(--grad)' }}
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  );
                }
              )}
            </nav>
          </LayoutGroup>
        </div>

        <div className="flex items-center gap-2 lg:gap-2.5 shrink-0">
          <Button
            asChild
            size="default"
            variant={isCheckActive ? 'secondary' : 'default'}
            className={cn(
              'hidden sm:inline-flex min-h-[44px] px-4 rounded-[12px] text-sm font-semibold whitespace-nowrap',
              !isCheckActive && 'btn-primary'
            )}
          >
            <Link href="/check" aria-current={isCheckActive ? 'page' : undefined}>
              <PlusCircle className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Check a spend
            </Link>
          </Button>

          {mounted && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="min-h-[44px] min-w-[44px] rounded-[12px]"
              aria-label={
                resolvedTheme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              title={
                resolvedTheme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          )}

          {isLoggedIn ? (
            <div className="relative" ref={menuRef}>
              <Button
                type="button"
                variant="outline"
                size="default"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="min-h-[44px] px-2.5 rounded-[12px] bg-surface/80 gap-2"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--clarity)] text-[var(--accent-foreground)] text-[11px] font-semibold"
                >
                  {getInitials(user?.name, user?.email)}
                </span>
                <span className="text-xs font-medium max-w-[112px] truncate">
                  {user?.is_guest
                    ? 'Guest'
                    : user?.name || user?.email?.split('@')[0] || 'Account'}
                  <span className="sr-only"> menu</span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Account navigation"
                  className="absolute right-0 mt-2 w-56 rounded-[14px] border border-border bg-card shadow-lg p-1.5 space-y-0.5 z-50"
                >
                  {(user?.email || user?.is_guest) && (
                    <div className="px-3 py-2 border-b border-border mb-1">
                      <p className="text-xs font-medium text-foreground truncate">
                        {user?.is_guest
                          ? 'Guest session'
                          : user?.name || 'Signed in'}
                      </p>
                      {user?.email && (
                        <p className="text-xs text-muted-foreground truncate">
                          {user.email}
                        </p>
                      )}
                    </div>
                  )}

                  <Link
                    role="menuitem"
                    href="/history"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 min-h-[40px] px-3 rounded-[10px] text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    <History className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    History
                  </Link>
                  <Link
                    role="menuitem"
                    href="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 min-h-[40px] px-3 rounded-[10px] text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    <Settings className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    Settings and privacy
                  </Link>
                  <Link
                    role="menuitem"
                    href="/data-sources"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 min-h-[40px] px-3 rounded-[10px] text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    <Database className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    Data sources
                  </Link>
                  <div className="border-t border-border my-1" />
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-[10px] text-sm text-foreground hover:bg-muted transition-colors text-left"
                  >
                    <LogOut className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="min-h-[44px] px-3.5 rounded-[10px] text-sm bg-card"
            >
              <Link href="/login">
                <LogIn className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Sign in
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
