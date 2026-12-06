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
  getMe,
  loginWithEmailPassword,
  loginWithGoogle as apiLoginWithGoogle,
  loginAsGuest as apiLoginAsGuest,
  registerUser,
  logoutUser,
  getToken,
  clearToken,
  type MeResponse,
} from '@/lib/api/client';

interface AuthContextValue {
  user: MeResponse | null;
  isAuthenticated: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerAccount: (email: string, password: string, name?: string) => Promise<void>;
  loginWithGoogleToken: (idToken: string) => Promise<void>;
  continueAsGuest: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MeResponse | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setUser(null);
      return;
    }
    let active = true;
    getMe()
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const res = await loginWithEmailPassword({ email, password });
    setUser({
      user_id: res.user_id,
      email: res.email ?? null,
      name: res.name ?? null,
      is_guest: false,
    });
  }, []);

  const registerAccount = useCallback(
    async (email: string, password: string, name?: string) => {
      const res = await registerUser({ email, password, name: name || null });
      setUser({
        user_id: res.user_id,
        email: res.email ?? null,
        name: res.name ?? null,
        is_guest: false,
      });
    },
    []
  );

  const loginWithGoogleToken = useCallback(async (idToken: string) => {
    const res = await apiLoginWithGoogle(idToken);
    setUser({
      user_id: res.user_id,
      email: res.email ?? null,
      name: res.name ?? null,
      is_guest: false,
    });
  }, []);

  const continueAsGuest = useCallback(async () => {
    const res = await apiLoginAsGuest();
    setUser({
      user_id: res.user_id,
      email: res.email ?? null,
      name: res.name ?? null,
      is_guest: true,
    });
  }, []);

  const logout = useCallback(() => {
    clearToken();
    void logoutUser();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user || getToken()),
        loginWithEmail,
        registerAccount,
        loginWithGoogleToken,
        continueAsGuest,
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
