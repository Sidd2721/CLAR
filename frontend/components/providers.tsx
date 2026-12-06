'use client';

import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/lib/context/auth-context';
import { PersonaProvider } from '@/contexts/PersonaContext';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <AuthProvider>
        <PersonaProvider>{children}</PersonaProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
