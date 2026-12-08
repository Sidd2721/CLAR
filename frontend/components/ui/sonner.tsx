'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

import { useFxConfig } from '@/lib/motion';

const Toaster = ({ toastOptions, ...props }: ToasterProps) => {
  const { resolvedTheme = 'system' } = useTheme();
  const { fx } = useFxConfig();

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps['theme']}
      className="toaster group"
      containerAriaLabel="Notifications"
      closeButton={false}
      duration={4200}
      gap={10}
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast:
            'glass-tier-a !rounded-[20px] !border !border-[var(--hairline)] !bg-[var(--panel)] !text-[var(--ink)] !shadow-[var(--shadow-lg)] !px-4 !py-3 text-sm',
          title: 'font-medium text-[var(--ink)]',
          description: 'text-[var(--ink-2)] text-xs',
          actionButton:
            '!rounded-[10px] !bg-[var(--brand-btn)] !text-[var(--btn-text)] !font-medium',
          cancelButton:
            '!rounded-[10px] !bg-[var(--sunken)] !text-[var(--ink)] !border !border-[var(--hairline)]',
          ...toastOptions?.classNames,
        },
        style: {
          transition: fx === 'off' ? 'none' : undefined,
          ...toastOptions?.style,
        },
      }}
      style={
        {
          '--normal-bg': 'var(--panel)',
          '--normal-text': 'var(--ink)',
          '--normal-border': 'var(--hairline)',
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
