import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[12px] text-sm font-medium transition-[transform,opacity,background-color,border-color,box-shadow] duration-150 ease-[var(--ease)] active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          'text-primary-foreground bg-[linear-gradient(180deg,color-mix(in_srgb,var(--brand)_86%,#ffffff),var(--brand))] shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_4px_12px_-4px_var(--glow-a)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),var(--glow-brand)]',
        destructive:
          'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/30 dark:bg-destructive/75',
        outline:
          'border border-line-strong/80 bg-surface/75 backdrop-blur-sm text-ink shadow-xs hover:bg-sunken/70 hover:border-line-strong',
        secondary:
          'border border-line bg-sunken/80 text-ink hover:bg-sunken hover:border-line-strong/70',
        ghost:
          'hover:bg-sunken/75 hover:text-ink active:translate-y-0',
        link: 'text-brand-text underline-offset-4 hover:underline active:translate-y-0',
      },
      size: {
        default: 'h-11 px-4 py-2 has-[>svg]:px-3.5',
        sm: 'h-9 rounded-[12px] gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-[52px] rounded-[12px] px-6 text-base has-[>svg]:px-5',
        icon: 'size-11 rounded-[12px]',
        'icon-sm': 'size-9 rounded-[12px]',
        'icon-lg': 'size-[52px] rounded-[12px]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
