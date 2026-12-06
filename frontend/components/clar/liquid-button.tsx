'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ButtonProps = React.ComponentProps<typeof Button>;

export interface LiquidButtonProps extends ButtonProps {
  /** Subtle liquid fill tone on pointer hover. */
  liquidTone?: 'brand' | 'surface';
}

/**
 * L3 Liquid Button:
 * - Tracks pointer entry coordinates (`--lx`, `--ly`) for radial hover fill
 * - Applies press squish (`scale(0.97, 0.95)`) on `:active`
 * - Preserves crisp `--focus-ring` for keyboard navigation
 */
export function LiquidButton({
  className,
  liquidTone = 'brand',
  asChild = false,
  onPointerEnter,
  onPointerMove,
  children,
  ...props
}: LiquidButtonProps) {
  const setPointerOrigin = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
      const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
      e.currentTarget.style.setProperty('--lx', `${Math.max(0, Math.min(100, x))}%`);
      e.currentTarget.style.setProperty('--ly', `${Math.max(0, Math.min(100, y))}%`);
    }
  };

  return (
    <Button
      asChild={asChild}
      onPointerEnter={(e) => {
        setPointerOrigin(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        setPointerOrigin(e);
        onPointerMove?.(e);
      }}
      className={cn(
        'btn-liquid',
        liquidTone === 'surface' && 'btn-liquid-surface',
        className
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <span className="relative z-10 inline-flex items-center justify-center gap-2">
          {children}
        </span>
      )}
    </Button>
  );
}
