'use client';

import * as React from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface LiquidButtonProps extends ButtonProps {
  /** Subtle liquid fill tone on pointer hover. */
  liquidTone?: 'brand' | 'surface';
}

/**
 * L3 Liquid Button (Spec 6.2):
 * - Primary: themed gradient + sheen + radial liquid fill from `--lx`/`--ly` & `--mx`/`--my`
 * - Surface: `.flow-border` conic sweep on focus/hover + translucent surface fill
 * - Magnet <= 6px in Full tier, press scale 0.97 + squash + ripple ring
 * - Fixed-width loading droplet (`loading`), neutral check (`success`), static disabled + reason
 */
export function LiquidButton({
  className,
  liquidTone = 'brand',
  asChild = false,
  variant,
  loading = false,
  success = false,
  disabledReason,
  magnet = true,
  onPointerEnter,
  onPointerMove,
  children,
  ...props
}: LiquidButtonProps) {
  const { fx } = useFxConfig();

  const updateCoordinates = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      const x = Math.round((relX / rect.width) * 100);
      const y = Math.round((relY / rect.height) * 100);
      e.currentTarget.style.setProperty('--lx', `${Math.max(0, Math.min(100, x))}%`);
      e.currentTarget.style.setProperty('--ly', `${Math.max(0, Math.min(100, y))}%`);
      e.currentTarget.style.setProperty('--mx', `${Math.round(relX)}px`);
      e.currentTarget.style.setProperty('--my', `${Math.round(relY)}px`);
    }
  };

  const resolvedVariant =
    variant ?? (liquidTone === 'surface' ? 'outline' : 'default');

  return (
    <Button
      asChild={asChild}
      variant={resolvedVariant}
      loading={loading}
      success={success}
      disabledReason={disabledReason}
      magnet={magnet}
      data-fx={fx}
      onPointerEnter={(e) => {
        updateCoordinates(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        updateCoordinates(e);
        onPointerMove?.(e);
      }}
      className={cn(
        'btn-liquid forced-colors:border-2 forced-colors:border-[ButtonText]',
        liquidTone === 'surface' && 'btn-liquid-surface flow-border',
        className
      )}
      {...props}
    >
      {children}
    </Button>
  );
}
