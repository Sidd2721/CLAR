'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  LogOut,
  LogIn,
  Sun,
  Moon,
  PlusCircle,
  LayoutGrid,
  BarChart3,
  FlaskConical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSession } from '@/contexts/SessionContext';
import { getToken, logout as apiLogout } from '@/lib/api/client';

export interface TopBarProps {
  showLogout?: boolean;
  onLogout?: () => void;
}

export const PRIMARY_NAV_ITEMS = [
  { href: '/check', label: 'Check a spend', shortLabel: 'Check', icon: PlusCircle },
  { href: '/overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutGrid },
  { href: '/insights', label: 'Insights', shortLabel: 'Insights', icon: BarChart3 },
  { href: '/sandbox', label: 'Practice', shortLabel: 'Practice', icon: FlaskConical },
];

export function TopBar({ showLogout, onLogout }: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { isSignedIn, signOut, refreshAuth } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    refreshAuth();
  }, [pathname, refreshAuth]);

  const isLoggedIn = showLogout ?? (isSignedIn || Boolean(mounted && getToken()));

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      apiLogout();
      signOut();
    }
    router.push('/login');
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="border-b border-border bg-card/95 backdrop-blur-sm sticky top-0 z-40">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 min-h-[44px] px-1 rounded-[10px] text-foreground hover:opacity-90"
        >
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-[10px] bg-primary text-primary-foreground inline-flex items-center justify-center font-display font-bold text-sm"
          >
            ||
          </span>
          <span className="font-display text-lg font-bold tracking-tight">CLAR</span>
        </Link>

        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
          {PRIMARY_NAV_ITEMS.map(({ href, label }) => {
            const active = pathname === href || (href === '/check' && pathname === '/app') || (href === '/overview' && pathname === '/dashboard');
            return (
              <Button
                key={href}
                asChild
                variant={active ? 'secondary' : 'ghost'}
                size="sm"
                className={cn(
                  'min-h-[40px] px-3.5 rounded-[10px] text-sm font-medium',
                  active
                    ? 'text-foreground bg-secondary border border-border'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Link href={href} aria-current={active ? 'page' : undefined}>
                  {label}
                </Link>
              </Button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {mounted && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="min-h-[44px] min-w-[44px] rounded-[10px]"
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
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="min-h-[44px] px-3 rounded-[10px] text-sm"
            >
              <LogOut className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Sign out
            </Button>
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
