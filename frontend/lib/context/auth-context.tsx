'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';

import {
  loginWithToken,
  logout as apiLogout,
  getToken,
  clearToken,
} from '@/lib/api/client';

interface User {
  id: string;
  email?: string;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  loginWithDevToken: (token: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  // 🔁 Restore session on refresh
  useEffect(() => {
    const token = getToken();
    if (token) {
      // Minimal user stub (backend is source of truth)
      setUser({ id: 'local-user' });
    }
  }, []);

  // 🔐 LOGIN using Google ID token or DEV token
  const loginWithDevToken = useCallback(async (token: string) => {
    const response = await loginWithToken(token);

    // We don’t decode JWT on frontend (by design)
    setUser({ id: 'authenticated-user' });
  }, []);

  const logout = useCallback(() => {
    clearToken();
    apiLogout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loginWithDevToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
