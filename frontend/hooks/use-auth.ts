'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { login as apiLogin, logout as apiLogout, clearToken, getToken, APIError } from '@/lib/api/client';

interface UseAuthResult {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  enterDemoMode: () => void;
}

export function useAuthActions(): UseAuthResult {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (typeof window !== 'undefined') {
      return !!getToken();
    }
    return false;
  });

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      await apiLogin(username, password);
      setIsAuthenticated(true);
      return true;
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError('Unable to connect. Please try again.');
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    apiLogout();
    clearToken();
    setIsAuthenticated(false);
    router.push('/login');
  }, [router]);

  const enterDemoMode = useCallback(() => {
    // Demo mode doesn't require authentication
    router.push('/app');
  }, [router]);

  return {
    isAuthenticated,
    isLoading,
    error,
    login,
    logout,
    enterDemoMode,
  };
}
