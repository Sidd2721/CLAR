'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/lib/context/auth-context';
import { PersonaProvider } from '@/lib/context/persona-context';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <AuthProvider>
      <PersonaProvider>
        {children}
      </PersonaProvider>
    </AuthProvider>
  );
}
