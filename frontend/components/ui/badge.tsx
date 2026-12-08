import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-[6px] border px-2.5 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 aria-invalid:border-[var(--verdict-reflect)] transition-[color,box-shadow,background-color] overflow-hidden',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-[var(--brand-btn)] text-[var(--btn-text)] [a&]:hover:brightness-95',
        secondary:
          'border-[var(--hairline)] bg-[var(--sunken)] text-[var(--ink)] [a&]:hover:border-[var(--brand-btn)]/40',
        destructive:
          'border-[var(--verdict-reflect-line)] bg-[var(--verdict-reflect-tint)] text-[var(--verdict-reflect)]',
        outline:
          'border-[var(--input-border)] bg-[var(--panel)] text-[var(--ink)] [a&]:hover:border-[var(--brand-btn)]',
        brand:
          'border-[var(--brand-btn)]/30 bg-[var(--brand-50)] text-[var(--brand-text)]',
        glass:
          'glass-tier-a text-[var(--ink)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'span';

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
