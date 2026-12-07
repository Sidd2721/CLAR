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
  APIError,
  clearToken,
  computeSandbox as apiComputeSandbox,
  createGoal,
  deleteAccountData as apiDeleteAccountData,
  deleteDecision as apiDeleteDecision,
  deleteGoal as apiDeleteGoal,
  deleteSandboxScenario as apiDeleteSandboxScenario,
  exportDecisionsCsv as apiExportDecisionsCsv,
  exportProfileData as apiExportProfileData,
  getBenchmarkAlternatives,
  getBenchmarkFd,
  getBenchmarkGold,
  getBenchmarkSources,
  getDashboardSummary,
  getDecisions,
  getGoalImpact,
  getGoals,
  getMe,
  getMonthlyInsights,
  getProfile,
  getSandboxScenarios,
  getToken,
  logoutUser,
  recordDecisionOutcome,
  saveSandboxScenario as apiSaveSandboxScenario,
  setToken,
  simulate as apiSimulate,
  simulateGuest as apiSimulateGuest,
  updateGoal,
  updateProfile,
  type ApiOutcome,
  type BenchmarkAlternativesResponse,
  type BenchmarkFdResponse,
  type BenchmarkGoldResponse,
  type BenchmarkSourcesResponse,
  type Category,
  type DashboardSummary,
  type Decision,
  type DecisionLogEntry,
  type DecisionQueryParams,
  type DecisionsExportParams,
  type DecisionsListResponse,
  type InsightsQueryParams,
  type GoalCreateRequest,
  type GoalImpactResponse,
  type GoalResponse,
  type GoalUpdateRequest,
  type MeResponse,
  type MonthlyInsights,
  type Persona,
  type ProfileResponse,
  type ProfileUpdateRequest,
  type SandboxComputeRequest,
  type SandboxComputeResponse,
  type SandboxItemResponse,
  type SandboxSaveRequest,
  type SimulateRequest,
  type SimulateResponse,
} from '@/lib/api/client';

export type SpendOutcome = 'Purchased' | 'Delayed' | 'Skip' | 'Undecided';
export type CursorMode = 'off' | 'ring' | 'liquid';
export type { ApiOutcome, Decision, SimulateRequest, SimulateResponse };

export function toApiOutcome(outcome: SpendOutcome | ApiOutcome): ApiOutcome {
  switch (outcome) {
    case 'Purchased':
    case 'purchased':
      return 'purchased';
    case 'Delayed':
    case 'delayed':
      return 'delayed';
    case 'Skip':
    case 'skipped':
      return 'skipped';
    case 'Undecided':
    case 'undecided':
    default:
      return 'undecided';
  }
}

export function formatOutcomeLabel(outcome: string | null | undefined): string | null {
  if (!outcome) return null;
  switch (outcome.toLowerCase()) {
    case 'purchased':
      return 'Bought it';
    case 'delayed':
      return 'Waiting';
    case 'skip':
    case 'skipped':
      return 'Skipped it';
    case 'undecided':
      return 'Still deciding';
    default:
      return outcome;
  }
}

export interface CheckDraft {
  amount?: number | null;
  category?: Category;
  isEssential?: boolean;
  monthlyIncome?: number;
  hourlyIncome?: number;
  monthlyHours?: number;
  discretionaryBudget?: number;
  essentialExpenses?: number;
  dailySpendCount?: number;
  monthlyMicroSpendTotal?: number;
  goalTitle?: string;
  goalTarget?: number;
  goalSaved?: number;
  goalMonthly?: number;
  goalActive?: boolean;
  plannedDate?: string | null;
  persona?: Persona;
  updatedAt?: string;
}

export interface UserNumbersProfile {
  monthly_income: number;
  hourly_earnings: number;
  hourly_income: number;
  monthly_hours: number;
  discretionary_budget: number;
  essential_expenses: number;
  spends_per_day: number;
  daily_spend_count: number;
  small_spend_total: number;
  monthly_micro_spend_total: number;
  persona: Persona;
  goal_active: boolean;
  is_example?: boolean;
}

export interface GoalRecord {
  id?: string;
  title: string;
  target_amount: number;
  saved_amount: number;
  monthly_contribution: number;
  is_active?: boolean;
  target_date?: string | null;
  created_at?: string;
}

export interface LegacyLocalData {
  hasGoal: boolean;
  hasOutcomes: boolean;
  hasPersona: boolean;
  goalDraft?: GoalCreateRequest;
  persona?: Persona;
}

const DRAFT_STORAGE_KEY = 'clar_check_draft';
const CURSOR_STORAGE_KEY = 'clar_cursor';
const CURSOR_EFFECTS_KEY = 'clar_cursor_effects';
const LEGACY_KEYS = ['clar_goal', 'clar_outcomes', 'clar_persona'] as const;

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

export function inspectLegacyLocalData(): LegacyLocalData | null {
  if (typeof window === 'undefined') return null;
  try {
    const rawGoal = localStorage.getItem('clar_goal');
    const rawOutcomes = localStorage.getItem('clar_outcomes');
    const rawPersona = localStorage.getItem('clar_persona');
    if (!rawGoal && !rawOutcomes && !rawPersona) return null;

    let goalDraft: GoalCreateRequest | undefined;
    if (rawGoal) {
      const parsed = JSON.parse(rawGoal) as Partial<GoalCreateRequest>;
      if (parsed && typeof parsed.target_amount === 'number' && parsed.target_amount > 0) {
        goalDraft = {
          title: parsed.title?.trim() || 'Savings goal',
          target_amount: parsed.target_amount,
          saved_amount: Math.max(0, Number(parsed.saved_amount ?? 0)),
          monthly_contribution: Math.max(0, Number(parsed.monthly_contribution ?? 0)),
          is_active: true,
        };
      }
    }

    const persona =
      rawPersona === 'aspirant' || rawPersona === 'senior' || rawPersona === 'family'
        ? rawPersona
        : undefined;

    return {
      hasGoal: Boolean(rawGoal),
      hasOutcomes: Boolean(rawOutcomes),
      hasPersona: Boolean(rawPersona),
      goalDraft,
      persona,
    };
  } catch {
    return null;
  }
}

export function clearLegacyLocalData(): void {
  if (typeof window === 'undefined') return;
  for (const key of LEGACY_KEYS) {
    localStorage.removeItem(key);
  }
}

interface SessionContextValue {
  isSignedIn: boolean;
  isAuthLoading: boolean;
  user: MeResponse | null;
  refreshAuth: () => Promise<void>;
  signOut: () => void;
  setSessionToken: (token: string) => void;
  handleSessionExpired: (draftToKeep?: CheckDraft) => void;
  cursorMode: CursorMode;
  setCursorMode: (mode: CursorMode) => void;
  cursorEnabled: boolean;
  setCursorEnabled: (enabled: boolean) => void;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [user, setUser] = useState<MeResponse | null>(null);
  const [cursorMode, setCursorModeState] = useState<CursorMode>('ring');
  const cursorEnabled = cursorMode !== 'off';

  const refreshAuth = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setIsSignedIn(false);
      setUser(null);
      setIsAuthLoading(false);
      return;
    }

    setIsSignedIn(true);
    try {
      const me = await getMe();
      setUser(me);
      setIsSignedIn(true);
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        clearToken();
        setUser(null);
        setIsSignedIn(false);
      }
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();

    if (typeof window !== 'undefined') {
      const pref = localStorage.getItem(CURSOR_STORAGE_KEY);
      const effectsPref = localStorage.getItem(CURSOR_EFFECTS_KEY);
      if (pref === 'off' || effectsPref === 'false') {
        setCursorModeState('off');
      } else if (pref === 'liquid') {
        setCursorModeState('liquid');
      } else {
        setCursorModeState('ring');
      }

      const handleCursorEvent = (event: Event) => {
        const custom = event as CustomEvent<{ enabled?: boolean; mode?: CursorMode }>;
        if (
          custom.detail?.mode === 'off' ||
          custom.detail?.mode === 'ring' ||
          custom.detail?.mode === 'liquid'
        ) {
          setCursorModeState(custom.detail.mode);
        } else if (typeof custom.detail?.enabled === 'boolean') {
          setCursorModeState(custom.detail.enabled ? 'ring' : 'off');
        }
      };
      const handleStorage = (event: StorageEvent) => {
        if (event.key === 'clar_token') {
          void refreshAuth();
        }
      };
      window.addEventListener('clar:cursor-effects', handleCursorEvent);
      window.addEventListener('storage', handleStorage);
      return () => {
        window.removeEventListener('clar:cursor-effects', handleCursorEvent);
        window.removeEventListener('storage', handleStorage);
      };
    }
  }, [refreshAuth]);

  const setSessionToken = useCallback(
    (token: string) => {
      setToken(token);
      setIsSignedIn(true);
      void refreshAuth();
    },
    [refreshAuth]
  );

  const signOut = useCallback(() => {
    void logoutUser();
    clearCheckDraft();
    setUser(null);
    setIsSignedIn(false);
  }, []);

  const handleSessionExpired = useCallback((draftToKeep?: CheckDraft) => {
    if (draftToKeep) {
      saveCheckDraft(draftToKeep);
    }
    clearToken();
    setUser(null);
    setIsSignedIn(false);
    toast.warning(
      "You've been signed out. Sign in to keep your checks. Your draft is saved.",
      {
        id: 'clar-session-expired',
        duration: 6000,
      }
    );
  }, []);

  const setCursorMode = useCallback((mode: CursorMode) => {
    setCursorModeState(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CURSOR_STORAGE_KEY, mode);
      localStorage.setItem(CURSOR_EFFECTS_KEY, String(mode !== 'off'));
      window.dispatchEvent(
        new CustomEvent('clar:cursor-effects', {
          detail: { enabled: mode !== 'off', mode },
        })
      );
    }
  }, []);

  const setCursorEnabled = useCallback(
    (enabled: boolean) => {
      setCursorMode(enabled ? 'ring' : 'off');
    },
    [setCursorMode]
  );

  return (
    <SessionContext.Provider
      value={{
        isSignedIn,
        isAuthLoading,
        user,
        refreshAuth,
        signOut,
        setSessionToken,
        handleSessionExpired,
        cursorMode,
        setCursorMode,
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
// Unified Typed Data Helpers (mapped 1:1 to live backend)
// =========================================================

export function mapProfileToNumbers(raw: ProfileResponse): UserNumbersProfile {
  const monthlyIncome = Number(raw.monthly_income ?? 0);
  const hourly = Number(raw.hourly_earnings ?? 0);
  const spendsPerDay = Number(raw.spends_per_day ?? 0);
  const smallSpendTotal = Number(raw.small_spend_total ?? 0);
  const persona: Persona =
    raw.persona === 'senior' || raw.persona === 'family'
      ? raw.persona
      : 'aspirant';

  return {
    monthly_income: monthlyIncome,
    hourly_earnings: hourly,
    hourly_income: hourly,
    monthly_hours: Number(raw.monthly_hours ?? 160),
    discretionary_budget: Number(raw.discretionary_budget ?? 0),
    essential_expenses: Number(raw.essential_expenses ?? 0),
    spends_per_day: spendsPerDay,
    daily_spend_count: spendsPerDay,
    small_spend_total: smallSpendTotal,
    monthly_micro_spend_total: smallSpendTotal,
    persona,
    goal_active: true,
    is_example: monthlyIncome <= 0 && hourly <= 0,
  };
}

export async function fetchUserProfile(): Promise<UserNumbersProfile | null> {
  const token = getToken();
  if (!token) return null;
  const raw = await getProfile();
  return mapProfileToNumbers(raw);
}

export async function saveUserProfile(
  patch: Partial<{
    monthly_income: number;
    hourly_earnings: number;
    hourly_income: number;
    monthly_hours: number;
    discretionary_budget: number;
    essential_expenses: number;
    spends_per_day: number;
    daily_spend_count: number;
    small_spend_total: number;
    monthly_micro_spend_total: number;
    persona: Persona;
  }>
): Promise<UserNumbersProfile> {
  const payload: ProfileUpdateRequest = {};
  if (typeof patch.monthly_income === 'number') {
    payload.monthly_income = Math.max(0, patch.monthly_income);
  }
  const hourly = patch.hourly_earnings ?? patch.hourly_income;
  if (typeof hourly === 'number') {
    payload.hourly_earnings = Math.max(0, hourly);
  }
  if (typeof patch.monthly_hours === 'number') {
    payload.monthly_hours = Math.max(1, Math.min(744, patch.monthly_hours));
  }
  if (typeof patch.discretionary_budget === 'number') {
    payload.discretionary_budget = Math.max(0, patch.discretionary_budget);
  }
  if (typeof patch.essential_expenses === 'number') {
    payload.essential_expenses = Math.max(0, patch.essential_expenses);
  }
  const spendsPerDay = patch.spends_per_day ?? patch.daily_spend_count;
  if (typeof spendsPerDay === 'number') {
    payload.spends_per_day = Math.max(0, Math.round(spendsPerDay));
  }
  const smallSpend = patch.small_spend_total ?? patch.monthly_micro_spend_total;
  if (typeof smallSpend === 'number') {
    payload.small_spend_total = Math.max(0, smallSpend);
  }
  if (patch.persona) {
    payload.persona = patch.persona;
  }
  const updated = await updateProfile(payload);
  return mapProfileToNumbers(updated);
}

export async function fetchGoals(): Promise<GoalResponse[]> {
  const token = getToken();
  if (!token) return [];
  return getGoals();
}

export async function fetchActiveGoal(): Promise<GoalResponse | null> {
  const token = getToken();
  if (!token) return null;
  const goals = await getGoals();
  if (!goals.length) return null;
  return goals.find((g) => g.is_active) ?? goals[0];
}

export async function saveGoalToApi(
  goal: GoalRecord
): Promise<{ savedToServer: boolean; goal: GoalResponse }> {
  const saved = goal.id
    ? await updateGoal(goal.id, {
        title: goal.title.trim(),
        target_amount: Math.max(1, Number(goal.target_amount)),
        saved_amount: Math.max(0, Number(goal.saved_amount ?? 0)),
        monthly_contribution: Math.max(0, Number(goal.monthly_contribution ?? 0)),
        is_active: goal.is_active ?? true,
        target_date: goal.target_date ?? null,
      } satisfies GoalUpdateRequest)
    : await createGoal({
        title: goal.title.trim(),
        target_amount: Math.max(1, Number(goal.target_amount)),
        saved_amount: Math.max(0, Number(goal.saved_amount ?? 0)),
        monthly_contribution: Math.max(0, Number(goal.monthly_contribution ?? 0)),
        is_active: goal.is_active ?? true,
        target_date: goal.target_date ?? null,
      } satisfies GoalCreateRequest);

  return { savedToServer: true, goal: saved };
}

export async function removeGoal(goalId: string): Promise<void> {
  await apiDeleteGoal(goalId);
}

export async function fetchGoalImpact(
  goalId: string
): Promise<GoalImpactResponse> {
  return getGoalImpact(goalId);
}

export async function submitOutcomeFeedback(
  decisionId: string | null | undefined,
  outcome: SpendOutcome | ApiOutcome
): Promise<{ savedToServer: boolean; outcome: ApiOutcome }> {
  const apiOutcome = toApiOutcome(outcome);
  if (!getToken() || !decisionId) {
    return { savedToServer: false, outcome: apiOutcome };
  }
  await recordDecisionOutcome(decisionId, apiOutcome);
  return { savedToServer: true, outcome: apiOutcome };
}

export async function fetchOverviewSummary(): Promise<DashboardSummary> {
  return getDashboardSummary();
}

export async function fetchDecisionsList(
  params: DecisionQueryParams = {}
): Promise<DecisionsListResponse> {
  return getDecisions(params);
}

export async function fetchRecentDecisions(
  limit = 6
): Promise<DecisionLogEntry[]> {
  const res = await getDecisions({ limit, offset: 0 });
  return res.items;
}

export async function removeDecision(decisionId: string): Promise<void> {
  await apiDeleteDecision(decisionId);
}

export async function downloadDecisionsCsv(
  params: DecisionsExportParams = {}
): Promise<void> {
  const blob = await apiExportDecisionsCsv(params);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `clar-decisions-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function fetchMonthlyInsights(
  monthOrParams: string | InsightsQueryParams
): Promise<MonthlyInsights> {
  return getMonthlyInsights(monthOrParams);
}

export async function fetchAlternatives(
  amount = 10000
): Promise<BenchmarkAlternativesResponse> {
  return getBenchmarkAlternatives(amount);
}

export async function fetchBenchmarkGold(
  amount = 10000
): Promise<BenchmarkGoldResponse> {
  return getBenchmarkGold(amount);
}

export async function fetchBenchmarkFd(
  amount = 10000,
  years = 1
): Promise<BenchmarkFdResponse> {
  return getBenchmarkFd(amount, years);
}

export async function fetchBenchmarkSources(): Promise<BenchmarkSourcesResponse> {
  return getBenchmarkSources();
}

export async function runSignedInCheck(payload: {
  amount: number;
  category: Category;
  is_essential?: boolean;
  planned_date?: string | null;
  numbersPatch?: Partial<{
    monthly_income: number;
    hourly_earnings: number;
    monthly_hours: number;
    discretionary_budget: number;
    essential_expenses: number;
    spends_per_day: number;
    small_spend_total: number;
  }>;
}): Promise<SimulateResponse> {
  if (payload.numbersPatch && Object.keys(payload.numbersPatch).length > 0) {
    await saveUserProfile(payload.numbersPatch);
  }
  return apiSimulate({
    amount: payload.amount,
    category: payload.category,
    is_essential: Boolean(payload.is_essential),
    planned_date: payload.planned_date ?? null,
  });
}

export async function runGuestCheck(payload: {
  amount: number;
  category: Category;
  is_essential?: boolean;
  planned_date?: string | null;
  monthly_income?: number | null;
  hourly_earnings?: number | null;
  monthly_hours?: number;
  discretionary_budget?: number | null;
  essential_expenses?: number | null;
  spends_per_day?: number | null;
  small_spend_total?: number | null;
  goal_title?: string | null;
  goal_target?: number | null;
  goal_saved?: number | null;
  goal_monthly?: number | null;
}): Promise<SimulateResponse> {
  return apiSimulateGuest({
    amount: payload.amount,
    category: payload.category,
    is_essential: Boolean(payload.is_essential),
    planned_date: payload.planned_date ?? null,
    monthly_income: payload.monthly_income ?? null,
    hourly_earnings: payload.hourly_earnings ?? null,
    monthly_hours: payload.monthly_hours ?? 160,
    discretionary_budget: payload.discretionary_budget ?? null,
    essential_expenses: payload.essential_expenses ?? null,
    spends_per_day: payload.spends_per_day ?? null,
    small_spend_total: payload.small_spend_total ?? null,
    goal_title: payload.goal_title ?? null,
    goal_target: payload.goal_target ?? null,
    goal_saved: payload.goal_saved ?? null,
    goal_monthly: payload.goal_monthly ?? null,
    similar_last_30d: 0,
    similar_count_30d: 0,
  });
}

export async function runSandboxCompute(
  payload: Partial<SandboxComputeRequest>
): Promise<SandboxComputeResponse> {
  return apiComputeSandbox(payload);
}

export async function savePracticeScenario(
  payload: SandboxSaveRequest
): Promise<SandboxItemResponse> {
  return apiSaveSandboxScenario(payload);
}

export async function fetchPracticeScenarios(): Promise<SandboxItemResponse[]> {
  return getSandboxScenarios();
}

export async function removePracticeScenario(scenarioId: string): Promise<void> {
  await apiDeleteSandboxScenario(scenarioId);
}

export async function downloadProfileExport(): Promise<Record<string, unknown>> {
  const data = await apiExportProfileData();
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `clar-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return data;
}

export async function deleteAccountAndSignOut(): Promise<void> {
  await apiDeleteAccountData();
  clearLegacyLocalData();
  clearCheckDraft();
}
