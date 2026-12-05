'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  loginWithToken,
  logout as apiLogout,
  clearToken,
  getToken,
  setToken,
  APIError,
} from '@/lib/api/client';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api';

interface UseAuthResult {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (token: string) => Promise<boolean>;
  loginWithGoogle: (googleToken: string) => Promise<boolean>;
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

  const login = useCallback(async (token: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      await loginWithToken(token);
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

  const loginWithGoogle = useCallback(
    async (googleToken: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`${API_BASE_URL}/auth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: googleToken }),
        });

        if (!response.ok) {
          throw new APIError(
            response.status,
            'Google authentication failed. Please try again.'
          );
        }

        const data = (await response.json()) as {
          access_token: string;
          token_type: string;
        };
        setToken(data.access_token);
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
    },
    []
  );

  const logout = useCallback(() => {
    apiLogout();
    clearToken();
    setIsAuthenticated(false);
    router.push('/login');
  }, [router]);

  const enterDemoMode = useCallback(() => {
    router.push('/app');
  }, [router]);

  return {
    isAuthenticated,
    isLoading,
    error,
    login,
    loginWithGoogle,
    logout,
    enterDemoMode,
  };
}
