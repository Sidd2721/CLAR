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
      className="clar-translucent-bar md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-[var(--surface)]/92 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 gap-1 px-1.5 py-1.5 items-end">
        {PRIMARY_NAV_ITEMS.map(({ href, shortLabel, icon: Icon }) => {
          const active =
            pathname === href ||
            (href === '/check' && pathname === '/app') ||
            (href === '/overview' && pathname === '/dashboard');
          const isCheck = href === '/check';

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-[12px] text-[11px] font-medium transition-colors',
                isCheck
                  ? 'bg-[var(--clarity)] text-white shadow-sm -translate-y-0.5 py-1.5'
                  : active
                    ? 'text-[var(--clarity)] bg-[var(--clarity)]/8'
                    : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full px-0.5">{shortLabel}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
