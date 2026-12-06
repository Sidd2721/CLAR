'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PRIMARY_NAV_ITEMS } from './top-bar';
import { cn } from '@/lib/utils';

export function BottomBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
        {PRIMARY_NAV_ITEMS.map(({ href, shortLabel, icon: Icon }) => {
          const active =
            pathname === href ||
            (href === '/check' && pathname === '/app') ||
            (href === '/overview' && pathname === '/dashboard');

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-[10px] text-xs font-medium transition-colors',
                active
                  ? 'text-[var(--clarity)] bg-[var(--clarity)]/8'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{shortLabel}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
