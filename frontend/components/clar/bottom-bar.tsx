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
      className="clar-translucent-bar glass md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line border-x-0 border-b-0 rounded-none pb-[env(safe-area-inset-bottom)]"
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
                'flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl text-[11px] font-medium transition-transform',
                isCheck
                  ? 'btn-primary -translate-y-1 py-1.5 px-1 text-white shadow-md active:translate-y-0'
                  : active
                    ? 'text-brand-text bg-brand/10 font-semibold'
                    : 'text-ink-2 hover:text-ink'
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
