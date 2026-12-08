import * as React from 'react';

import { cn } from '@/lib/utils';

export type CardTier = 'panel' | 'raised' | 'glass';

export interface CardProps extends React.ComponentProps<'div'> {
  /** Surface depth tier per Spec 5.5 & 6.7. */
  tier?: CardTier;
  /** Glass tier when `tier="glass"`. Tier B adds Chromium noise/edge refraction in Full fx. */
  glassTier?: 'a' | 'b';
  /** Enables delegated `[data-spot]` radial pointer spotlight (default true for raised/glass). */
  spotlight?: boolean;
  /** Adds subtle `-2px` lift on hover for clickable cards only (Spec 7.3). */
  interactive?: boolean;
}

function Card({
  className,
  tier = 'panel',
  glassTier = 'a',
  spotlight,
  interactive = false,
  ...props
}: CardProps) {
  const enableSpot = spotlight ?? (tier === 'raised' || tier === 'glass');

  return (
    <div
      data-slot="card"
      data-tier={tier}
      data-spot={enableSpot ? '' : undefined}
      className={cn(
        'text-[var(--ink)] flex flex-col gap-6 py-6 transition-[transform,box-shadow,border-color] duration-200 ease-[var(--ease-standard)]',
        tier === 'panel' &&
          'rounded-[12px] border border-[var(--hairline)] bg-[var(--panel)] shadow-[var(--shadow-sm)]',
        tier === 'raised' && 'raised rounded-[20px]',
        tier === 'glass' &&
          cn('rounded-[20px]', glassTier === 'b' ? 'glass-tier-b' : 'glass-tier-a'),
        interactive && 'clar-hover cursor-pointer',
        className
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6',
        className
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-title"
      className={cn('leading-none font-semibold font-display text-[var(--ink)]', className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-description"
      className={cn('text-[var(--ink-2)] text-sm', className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
        className
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-content"
      className={cn('px-6', className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center px-6 [.border-t]:pt-6', className)}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
};
