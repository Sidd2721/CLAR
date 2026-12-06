'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Lock } from 'lucide-react';
import { GUEST_BOTTOM_NAV_ITEMS, PRIMARY_NAV_ITEMS } from './top-bar';
import { useSession } from '@/contexts/SessionContext';
import { getToken } from '@/lib/api/client';
import { cn } from '@/lib/utils';

export function BottomBar() {
  const pathname = usePathname();
  const { isSignedIn } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLoggedIn = isSignedIn || Boolean(mounted && getToken());
  const items = isLoggedIn ? PRIMARY_NAV_ITEMS : GUEST_BOTTOM_NAV_ITEMS;

  return (
    <nav
      aria-label="Mobile navigation"
      className="clar-translucent-bar glass md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line border-x-0 border-b-0 rounded-none pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 gap-1 px-1.5 py-1.5 items-end">
        {items.map(({ href, shortLabel, label, icon: Icon, requiresAuth }) => {
          const active =
            pathname === href ||
            (href === '/check' && pathname === '/app') ||
            (href === '/overview' && pathname === '/dashboard');
          const isCheck = href === '/check';
          const locked = Boolean(!isLoggedIn && requiresAuth);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              aria-label={locked ? `${label}, needs sign-in` : label}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] px-1 py-1 rounded-xl text-[11px] font-medium transition-transform',
                isCheck
                  ? 'min-h-[54px] -translate-y-1.5 rounded-2xl text-white shadow-md active:translate-y-0 font-semibold'
                  : active
                    ? 'text-brand-text bg-brand/12 font-semibold'
                    : locked
                      ? 'text-ink-3 hover:text-ink'
                      : 'text-ink-2 hover:text-ink'
              )}
              style={isCheck ? { background: 'var(--grad)' } : undefined}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {locked && (
                  <Lock
                    className="h-2.5 w-2.5 absolute -top-1 -right-2.5 opacity-80"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className="leading-none whitespace-nowrap">{shortLabel || label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
