'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import {
  API_BASE_URL,
  APIError,
  clearToken,
  getToken,
  setToken,
  type Category,
  type Decision,
  type DecisionLogEntry,
  type Persona,
  type SimulateRequest,
  type SimulateResponse,
} from '@/lib/api/client';

export type SpendOutcome = 'Purchased' | 'Delayed' | 'Skip' | 'Undecided';

export interface CheckDraft {
  amount?: number | null;
  category?: Category;
  isEssential?: boolean;
  dailySpendCount?: number;
  monthlyMicroSpendTotal?: number;
  monthlyIncome?: number;
  hourlyIncome?: number;
  goalActive?: boolean;
  persona?: Persona;
  updatedAt?: string;
}

export interface BenchmarkEntry {
  value: string | number | null;
  unit: string;
  source: string;
  source_url: string;
  fetched_at: string | null;
  cache_state: 'fresh' | 'cached' | 'stale' | 'unavailable' | string;
  note?: string | null;
  attribution?: string | null;
  price_per_gram_inr?: string | number | null;
  annual_rate_percent?: string | number | null;
  years?: number;
  compounding?: string;
  illustration?: boolean;
  error?: string;
}

export interface AlternativesResponse {
  amount_inr: string | number | null;
  gold: BenchmarkEntry;
  fd: BenchmarkEntry;
  mutual_fund?: BenchmarkEntry;
  usd?: BenchmarkEntry;
  error?: string;
}

export interface BenchmarkStatusResponse {
  cache_backend: string;
  checked_at: string;
  sources: Record<
    string,
    {
      source?: string;
      source_url?: string;
      fetched_at?: string | null;
      expires_at?: string | null;
      ttl_remaining_seconds?: number | null;
      cache_state?: string;
      note?: string | null;
      enabled?: boolean;
    }
  >;
}

export interface ExtendedDashboardSummary {
  ALLOW: number;
  WARN: number;
  REFLECT: number;
  total_decisions?: number;
  total_amount?: number;
  purchased_amount?: number;
  skipped_or_delayed_amount?: number;
  recent_decisions?: Array<DecisionLogEntry & { outcome?: SpendOutcome | null }>;
}

export interface UserNumbersProfile {
  monthly_income: number;
  hourly_income: number;
  daily_spend_count: number;
  monthly_micro_spend_total: number;
  goal_active: boolean;
  is_example?: boolean;
}

export interface GoalRecord {
  id?: string;
  title: string;
  target_amount: number;
  saved_amount?: number;
  monthly_contribution: number;
}

const DRAFT_STORAGE_KEY = 'clar_check_draft';
const CURSOR_STORAGE_KEY = 'clar_cursor';

export function saveCheckDraft(draft: CheckDraft): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({ ...draft, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore sessionStorage quota errors
  }
}

export function loadCheckDraft(): CheckDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CheckDraft;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function clearCheckDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

interface SessionContextValue {
  isSignedIn: boolean;
  refreshAuth: () => void;
  signOut: () => void;
  setSessionToken: (token: string) => void;
  handleSessionExpired: (draftToKeep?: CheckDraft) => void;
  cursorEnabled: boolean;
  setCursorEnabled: (enabled: boolean) => void;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [cursorEnabled, setCursorEnabledState] = useState(true);

  const refreshAuth = useCallback(() => {
    setIsSignedIn(Boolean(getToken()));
  }, []);

  useEffect(() => {
    refreshAuth();
    if (typeof window !== 'undefined') {
      const pref = localStorage.getItem(CURSOR_STORAGE_KEY);
      if (pref === 'off') {
        setCursorEnabledState(false);
      }
    }
  }, [refreshAuth]);

  const setSessionToken = useCallback((token: string) => {
    setToken(token);
    setIsSignedIn(true);
  }, []);

  const signOut = useCallback(() => {
    clearToken();
    setIsSignedIn(false);
  }, []);

  const handleSessionExpired = useCallback((draftToKeep?: CheckDraft) => {
    if (draftToKeep) {
      saveCheckDraft(draftToKeep);
    }
    clearToken();
    setIsSignedIn(false);
    toast.warning("You've been signed out. Sign in to keep your checks. Your draft is saved.", {
      id: 'clar-session-expired',
      duration: 6000,
    });
  }, []);

  const setCursorEnabled = useCallback((enabled: boolean) => {
    setCursorEnabledState(enabled);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CURSOR_STORAGE_KEY, enabled ? 'on' : 'off');
    }
  }, []);

  return (
    <SessionContext.Provider
      value={{
        isSignedIn,
        refreshAuth,
        signOut,
        setSessionToken,
        handleSessionExpired,
        cursorEnabled,
        setCursorEnabled,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return ctx;
}

// =========================================================
// API Helpers for TanStack Query & Extended Endpoints
// =========================================================

export async function fetchAlternatives(amount: number): Promise<AlternativesResponse> {
  const res = await fetch(
    `${API_BASE_URL}/benchmarks/alternatives?amount=${encodeURIComponent(String(amount))}`
  );
  if (!res.ok) {
    throw new APIError(res.status, 'Could not load alternative benchmarks.');
  }
  return res.json();
}

export async function fetchBenchmarksStatus(): Promise<BenchmarkStatusResponse> {
  const res = await fetch(`${API_BASE_URL}/benchmarks/status`);
  if (!res.ok) {
    throw new APIError(res.status, 'Could not load benchmark source status.');
  }
  return res.json();
}

export async function fetchOverviewSummary(): Promise<ExtendedDashboardSummary> {
  const token = getToken();
  if (!token) throw new APIError(401, 'Not authenticated');
  const res = await fetch(`${API_BASE_URL}/dashboard/summary`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401 || res.status === 403) {
    clearToken();
    throw new APIError(res.status, 'Session expired.');
  }
  if (!res.ok) {
    throw new APIError(res.status, 'Could not load overview summary.');
  }
  return res.json();
}

export async function fetchDecisionsWithAuth(): Promise<
  Array<DecisionLogEntry & { outcome?: SpendOutcome | null }>
> {
  const token = getToken();
  if (!token) throw new APIError(401, 'Not authenticated');
  const res = await fetch(`${API_BASE_URL}/decisions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401 || res.status === 403) {
    clearToken();
    throw new APIError(res.status, 'Session expired.');
  }
  if (!res.ok) {
    throw new APIError(res.status, 'Could not load decision history.');
  }
  return res.json();
}

export async function fetchUserProfile(): Promise<UserNumbersProfile | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401 || res.status === 403) {
      clearToken();
      throw new APIError(res.status, 'Session expired.');
    }
    if (res.status === 404 || res.status === 405) {
      return null;
    }
    if (!res.ok) return null;
    return res.json();
  } catch (err) {
    if (err instanceof APIError) throw err;
    return null;
  }
}

export async function saveUserProfile(
  profile: UserNumbersProfile
): Promise<{ savedToServer: boolean; profile: UserNumbersProfile }> {
  const token = getToken();
  if (!token) throw new APIError(401, 'Not authenticated');
  try {
    const res = await fetch(`${API_BASE_URL}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profile),
    });
    if (res.status === 401 || res.status === 403) {
      clearToken();
      throw new APIError(res.status, 'Session expired.');
    }
    if (res.status === 404 || res.status === 405) {
      return { savedToServer: false, profile };
    }
    if (!res.ok) {
      throw new APIError(res.status, 'Could not save your numbers.');
    }
    const data = (await res.json()) as UserNumbersProfile;
    return { savedToServer: true, profile: data };
  } catch (err) {
    if (err instanceof APIError) throw err;
    return { savedToServer: false, profile };
  }
}

export async function fetchActiveGoal(): Promise<GoalRecord | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/goals`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401 || res.status === 403) {
      clearToken();
      throw new APIError(res.status, 'Session expired.');
    }
    if (res.status === 404 || res.status === 405) return null;
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data)) {
      return (data[0] as GoalRecord) ?? null;
    }
    return data as GoalRecord;
  } catch (err) {
    if (err instanceof APIError) throw err;
    return null;
  }
}

export async function saveGoalToApi(
  goal: GoalRecord
): Promise<{ savedToServer: boolean; goal: GoalRecord }> {
  const token = getToken();
  if (!token) throw new APIError(401, 'Not authenticated');
  try {
    const res = await fetch(`${API_BASE_URL}/goals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(goal),
    });
    if (res.status === 401 || res.status === 403) {
      clearToken();
      throw new APIError(res.status, 'Session expired.');
    }
    if (res.status === 404 || res.status === 405) {
      return { savedToServer: false, goal };
    }
    if (!res.ok) {
      throw new APIError(res.status, 'Could not save goal.');
    }
    const saved = (await res.json()) as GoalRecord;
    return { savedToServer: true, goal: saved };
  } catch (err) {
    if (err instanceof APIError) throw err;
    return { savedToServer: false, goal };
  }
}

export async function submitOutcomeFeedback(
  decisionId: string | undefined,
  outcome: SpendOutcome
): Promise<{ savedToServer: boolean }> {
  const token = getToken();
  if (!token || !decisionId) {
    return { savedToServer: false };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/decisions/${encodeURIComponent(decisionId)}/outcome`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ outcome }),
    });
    if (res.status === 401 || res.status === 403) {
      clearToken();
      throw new APIError(res.status, 'Session expired.');
    }
    if (res.status === 404 || res.status === 405) {
      return { savedToServer: false };
    }
    if (!res.ok) {
      throw new APIError(res.status, 'Could not save your choice.');
    }
    return { savedToServer: true };
  } catch (err) {
    if (err instanceof APIError) throw err;
    return { savedToServer: false };
  }
}

export async function simulatePracticeSpend(
  request: SimulateRequest
): Promise<{
  response: (SimulateResponse & { id?: string; remaining_balance?: number }) | null;
  guestUnavailable: boolean;
}> {
  const token = getToken();
  const endpoint = token ? `${API_BASE_URL}/sandbox/simulate` : `${API_BASE_URL}/sandbox/guest/simulate`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(request),
  });

  if (token && (res.status === 401 || res.status === 403)) {
    clearToken();
    throw new APIError(res.status, 'Session expired.');
  }

  if (!token && (res.status === 404 || res.status === 401 || res.status === 403)) {
    return { response: null, guestUnavailable: true };
  }

  if (!res.ok) {
    throw new APIError(res.status, 'Practice check could not be completed. Try again.');
  }

  return { response: await res.json(), guestUnavailable: false };
}

export type { Decision, SimulateRequest, SimulateResponse };
