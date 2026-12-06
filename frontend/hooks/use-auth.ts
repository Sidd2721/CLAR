'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  loginWithEmailPassword,
  registerUser,
  loginWithGoogle as apiLoginWithGoogle,
  loginAsGuest as apiLoginAsGuest,
  logoutUser,
  getToken,
  APIError,
} from '@/lib/api/client';
import { useSession } from '@/contexts/SessionContext';

interface UseAuthResult {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, name?: string) => Promise<boolean>;
  loginWithGoogle: (googleToken: string) => Promise<boolean>;
  loginAsGuest: () => Promise<boolean>;
  logout: () => void;
  enterDemoMode: () => void;
}

export function useAuthActions(): UseAuthResult {
  const router = useRouter();
  const { refreshAuth } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (typeof window !== 'undefined') {
      return Boolean(getToken());
    }
    return false;
  });

  const clearError = useCallback(() => setError(null), []);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);
      try {
        await loginWithEmailPassword({ email, password });
        setIsAuthenticated(true);
        await refreshAuth();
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
    [refreshAuth]
  );

  const register = useCallback(
    async (email: string, password: string, name?: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);
      try {
        await registerUser({ email, password, name: name || null });
        setIsAuthenticated(true);
        await refreshAuth();
        return true;
      } catch (err) {
        if (err instanceof APIError) {
          setError(err.message);
        } else {
          setError('Unable to create account. Please try again.');
        }
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [refreshAuth]
  );

  const loginWithGoogle = useCallback(
    async (googleToken: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);
      try {
        await apiLoginWithGoogle(googleToken);
        setIsAuthenticated(true);
        await refreshAuth();
        return true;
      } catch (err) {
        if (err instanceof APIError) {
          setError(err.message);
        } else {
          setError('Google sign-in is unavailable right now.');
        }
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [refreshAuth]
  );

  const loginAsGuest = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      await apiLoginAsGuest();
      setIsAuthenticated(true);
      await refreshAuth();
      return true;
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError('Could not start a guest session. Please try again.');
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [refreshAuth]);

  const logout = useCallback(() => {
    void logoutUser();
    setIsAuthenticated(false);
    void refreshAuth();
    router.push('/login');
  }, [refreshAuth, router]);

  const enterDemoMode = useCallback(() => {
    router.push('/sandbox');
  }, [router]);

  return {
    isAuthenticated,
    isLoading,
    error,
    clearError,
    loginWithEmail,
    register,
    loginWithGoogle,
    loginAsGuest,
    logout,
    enterDemoMode,
  };
}
