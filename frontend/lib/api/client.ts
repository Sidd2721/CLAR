// CLAR API Client — Single source of truth derived from live backend OpenAPI schema
import type { components } from '@/lib/types/openapi';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || '/api';

// =====================
// Core Types (from OpenAPI)
// =====================

export type Decision = 'ALLOW' | 'WARN' | 'REFLECT';
export type Persona = 'aspirant' | 'senior' | 'family';
export type Category =
  | 'food'
  | 'shopping'
  | 'travel'
  | 'entertainment'
  | 'utilities'
  | 'transport'
  | 'health'
  | 'other'
  | 'rent'
  | 'groceries'
  | 'education';

export type ApiOutcome = components['schemas']['OutcomeRequest']['outcome'];

export type AuthResponse = components['schemas']['AuthResponse'];
export type MeResponse = components['schemas']['MeResponse'];
export type LogoutResponse = components['schemas']['LogoutResponse'];
export type LoginRequest = components['schemas']['LoginRequest'];
export type RegisterRequest = components['schemas']['RegisterRequest'];
export type GoogleLoginRequest = components['schemas']['GoogleLoginRequest'];

export type RawSimulateRequest = components['schemas']['SimulateRequest'];
export type RawGuestSimulateRequest = components['schemas']['GuestSimulateRequest'];
export type RawSimulateResponse = components['schemas']['SimulateResponse'];

export type ProfileResponse = components['schemas']['ProfileResponse'];
export type ProfileUpdateRequest = components['schemas']['ProfileUpdateRequest'];

export type GoalResponse = components['schemas']['GoalResponse'];
export type GoalCreateRequest = components['schemas']['GoalCreateRequest'];
export type GoalUpdateRequest = components['schemas']['GoalUpdateRequest'];
export type GoalImpactResponse = components['schemas']['GoalImpactResponse'];

export type DecisionItemResponse = components['schemas']['DecisionItemResponse'];
export type DecisionLogEntry = DecisionItemResponse;
export type DecisionsListResponse = components['schemas']['DecisionsListResponse'];
export type OutcomeResponse = components['schemas']['OutcomeResponse'];

export type DashboardSummary = components['schemas']['DashboardSummaryResponse'];
export type MonthlyInsights = components['schemas']['MonthlyInsightsResponse'];

export type SandboxKind = components['schemas']['SandboxComputeRequest']['kind'];
export type SandboxComputeRequest = components['schemas']['SandboxComputeRequest'];
export type SandboxComputeResponse = components['schemas']['SandboxComputeResponse'];
export type SandboxSaveRequest = components['schemas']['SandboxSaveRequest'];
export type SandboxItemResponse = components['schemas']['SandboxItemResponse'];
export type HealthResponse = components['schemas']['HealthResponse'];

// Typed nested blocks returned by /api/simulate and /api/simulate/guest
export interface AwarenessMetrics {
  amount: number;
  hours: number;
  days_of_work: number;
  income_share: number;
}

export interface AlignmentMetrics {
  budget_share: number | null;
  goal_title: string | null;
  goal_months_now: number | null;
  goal_months_with_purchase: number | null;
  goal_delay_months: number | null;
}

export interface FdRateBand {
  rate: number;
  maturity: number;
}

export interface AlternativesMetrics {
  gold: {
    grams: number;
    inr_per_gram?: number;
    freshness: string;
    source: string;
  };
  fd: {
    '1y': FdRateBand;
    '3y': FdRateBand;
    '5y': FdRateBand;
    freshness: string;
    source: string;
  };
}

export interface SimulateResponse {
  decision_id: string | null;
  verdict: Decision;
  score: number;
  sentence: string;
  reasons: string[];
  awareness: AwarenessMetrics;
  alignment: AlignmentMetrics;
  alternatives: AlternativesMetrics;
}

export type SimulateRequest = RawSimulateRequest;
export type GuestSimulateRequest = RawGuestSimulateRequest;

export interface BenchmarkGoldResponse {
  amount: number;
  grams: number;
  inr_per_gram: number;
  source: string;
  freshness: string;
}

export interface BenchmarkFdResponse {
  amount: number;
  years: number;
  rate: number;
  maturity: number;
  source: string;
  freshness: string;
}

export interface BenchmarkTimeCostResponse {
  amount: number;
  hourly: number;
  hours: number;
  days_of_work: number;
  income_share: number | null;
  source: string;
  freshness: string;
}

export interface BenchmarkAlternativesResponse {
  amount: number;
  gold: {
    grams: number;
    inr_per_gram: number;
    source: string;
    freshness: string;
  };
  fd: {
    '1y': FdRateBand;
    '3y': FdRateBand;
    '5y': FdRateBand;
    source: string;
    freshness: string;
  };
  source: string;
  freshness: string;
}

export interface BenchmarkFestivalsResponse {
  country: string;
  festivals: Array<{ name: string; month: string; note: string }>;
  source: string;
  freshness: string;
}

export interface BenchmarkCurrencyResponse {
  base: string;
  target: string;
  rate: number;
  amount_inr: number;
  amount_usd: number;
  source: string;
  freshness: string;
}

export interface BenchmarkSourceEntry {
  benchmark: string;
  value: string;
  source: string;
  freshness: string;
}

export interface BenchmarkSourcesResponse {
  sources: BenchmarkSourceEntry[];
  source: string;
  freshness: string;
}

export interface DecisionQueryParams {
  month?: string;
  date_from?: string;
  date_to?: string;
  verdict?: Decision | '';
  category?: Category | '';
  limit?: number;
  offset?: number;
}

export interface DecisionsExportParams {
  month?: string;
  date_from?: string;
  date_to?: string;
  verdict?: Decision | '';
  category?: Category | '';
}

export interface InsightsQueryParams {
  month?: string;
  date_from?: string;
  date_to?: string;
}

// =====================
// Token management
// =====================

let accessToken: string | null = null;

export function setToken(token: string | null) {
  accessToken = token;
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      localStorage.setItem('clar_token', token);
    } else {
      localStorage.removeItem('clar_token');
    }
  } catch {
    // ignore storage restriction
  }
}

export function getToken(): string | null {
  if (typeof window !== 'undefined') {
    try {
      accessToken = localStorage.getItem('clar_token');
    } catch {
      return accessToken;
    }
  }
  return accessToken;
}

export function clearToken() {
  accessToken = null;
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('clar_token');
    } catch {
      // ignore storage restriction
    }
  }
}

// =====================
// Error handling & Resilience (Timeouts, Retries, Diagnostics)
// =====================

export type ClarErrorKind =
  | 'network'
  | 'timeout'
  | 'offline'
  | 'auth'
  | 'validation'
  | 'rate_limit'
  | 'unavailable'
  | 'server'
  | 'unknown';

export interface DiagnosticEvent {
  kind: ClarErrorKind;
  status: number;
  path: string;
  time: string;
}

const DIAGNOSTICS_MAX = 5;
const diagnosticsBuffer: DiagnosticEvent[] = [];

export function getDiagnosticsBuffer(): DiagnosticEvent[] {
  return [...diagnosticsBuffer];
}

function recordDiagnostic(kind: ClarErrorKind, status: number, url: string) {
  const pathOnly = url.split('?')[0].replace(/^https?:\/\/[^/]+/, '');
  diagnosticsBuffer.unshift({
    kind,
    status,
    path: pathOnly,
    time: new Date().toISOString(),
  });
  if (diagnosticsBuffer.length > DIAGNOSTICS_MAX) {
    diagnosticsBuffer.length = DIAGNOSTICS_MAX;
  }
}

export class APIError extends Error {
  public kind: ClarErrorKind;
  public retryable: boolean;
  public requestId?: string;
  public userMessage: string;

  constructor(
    public status: number,
    message: string,
    public detail?: string,
    kind?: ClarErrorKind,
    retryable?: boolean,
    requestId?: string
  ) {
    super(message);
    this.name = 'APIError';
    this.userMessage = message;
    this.kind =
      kind ??
      (status === 401 || status === 403
        ? 'auth'
        : status === 422
          ? 'validation'
          : status === 429
            ? 'rate_limit'
            : status === 503
              ? 'unavailable'
              : status >= 500
                ? 'server'
                : 'unknown');
    this.retryable =
      retryable ?? (status === 0 || status === 429 || status >= 500);
    this.requestId = requestId;
  }
}

const GET_TIMEOUT_MS = 15_000;
const MUTATION_TIMEOUT_MS = 20_000;
const GET_RETRY_DELAYS = [500, 1500];

async function clarFetch(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const isGet = method === 'GET' || method === 'HEAD';
  const timeoutMs = isGet ? GET_TIMEOUT_MS : MUTATION_TIMEOUT_MS;
  const maxAttempts = isGet ? 1 + GET_RETRY_DELAYS.length : 1;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    recordDiagnostic('offline', 0, url);
    throw new APIError(
      0,
      "You're offline. Your draft is saved.",
      undefined,
      'offline',
      true
    );
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    if (init.signal) {
      init.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (isGet && (response.status === 502 || response.status === 503 || response.status === 504) && attempt < maxAttempts - 1) {
        const delay = GET_RETRY_DELAYS[attempt] + Math.round(Math.random() * 150);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      return response;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (isGet && attempt < maxAttempts - 1 && !init.signal?.aborted) {
        const delay = GET_RETRY_DELAYS[attempt] + Math.round(Math.random() * 150);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      const kind: ClarErrorKind = isAbort ? 'timeout' : 'network';
      recordDiagnostic(kind, 0, url);
      throw new APIError(
        0,
        "Couldn't reach CLAR. Check your connection and try again.",
        err instanceof Error ? err.message : undefined,
        kind,
        true
      );
    }
  }

  recordDiagnostic('network', 0, url);
  throw lastError instanceof APIError
    ? lastError
    : new APIError(
        0,
        "Couldn't reach CLAR. Check your connection and try again.",
        undefined,
        'network',
        true
      );
}

function extractDetail(body: unknown): string | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const raw = (body as { detail?: unknown }).detail;
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (Array.isArray(raw) && raw.length > 0) {
    const first = raw[0] as { msg?: string };
    if (first?.msg) return first.msg;
  }
  return undefined;
}

async function handleResponse<T>(
  response: Response,
  options?: { suppressAuthClear?: boolean; custom401?: string }
): Promise<T> {
  const reqId = response.headers.get('x-request-id') ?? undefined;

  if (response.status === 401 || response.status === 403) {
    if (!options?.suppressAuthClear) {
      clearToken();
    }
    let detail: string | undefined;
    try {
      detail = extractDetail(await response.json());
    } catch {
      detail = undefined;
    }
    recordDiagnostic('auth', response.status, response.url || '/api');
    throw new APIError(
      response.status,
      options?.custom401 || detail || 'Session expired. Please sign in again.',
      detail,
      'auth',
      false,
      reqId
    );
  }

  if (!response.ok) {
    let detail: string | undefined;
    try {
      detail = extractDetail(await response.json());
    } catch {
      detail = undefined;
    }

    if (response.status === 422) {
      recordDiagnostic('validation', 422, response.url || '/api');
      throw new APIError(
        422,
        detail || 'Please check the numbers or fields you entered.',
        detail,
        'validation',
        false,
        reqId
      );
    }

    if (response.status === 429) {
      recordDiagnostic('rate_limit', 429, response.url || '/api');
      const retryAfter = response.headers.get('retry-after');
      const mins = retryAfter && Number(retryAfter) > 0 ? Math.max(1, Math.ceil(Number(retryAfter) / 60)) : null;
      throw new APIError(
        429,
        mins
          ? `You've reached the limit for checks without an account. Sign in to keep going, or try again in ${mins} minutes.`
          : "You've reached the limit for checks without an account. Sign in to keep going, or try again in a few minutes.",
        detail,
        'rate_limit',
        true,
        reqId
      );
    }

    if (response.status === 409) {
      recordDiagnostic('validation', 409, response.url || '/api');
      throw new APIError(
        409,
        detail || 'An account with this email already exists. Sign in instead.',
        detail,
        'validation',
        false,
        reqId
      );
    }

    if (response.status === 404) {
      recordDiagnostic('unknown', 404, response.url || '/api');
      throw new APIError(404, detail || 'This record was not found.', detail, 'unknown', false, reqId);
    }

    if (response.status === 503) {
      recordDiagnostic('unavailable', 503, response.url || '/api');
      throw new APIError(
        503,
        detail || "Google sign-in isn't available right now. Use email or continue as guest.",
        detail,
        'unavailable',
        true,
        reqId
      );
    }

    recordDiagnostic('server', response.status, response.url || '/api');
    throw new APIError(
      response.status,
      'Something went wrong on our side. Try again.',
      detail,
      'server',
      true,
      reqId
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    recordDiagnostic('server', response.status, response.url || '/api');
    throw new APIError(
      response.status || 500,
      'Something went wrong on our side. Try again.',
      'Malformed JSON response',
      'server',
      true,
      reqId
    );
  }
}

function authHeaders(token?: string): Record<string, string> {
  const active = token ?? getToken();
  if (!active) {
    throw new APIError(401, 'Please sign in to continue.', undefined, 'auth', false);
  }
  return {
    Authorization: `Bearer ${active}`,
  };
}

// =====================
// AUTH (6 endpoints)
// =====================

export async function registerUser(payload: RegisterRequest): Promise<AuthResponse> {
  const response = await clarFetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<AuthResponse>(response, {
    suppressAuthClear: true,
  });
  setToken(data.token);
  return data;
}

export async function loginWithEmailPassword(
  payload: LoginRequest
): Promise<AuthResponse> {
  const response = await clarFetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<AuthResponse>(response, {
    suppressAuthClear: true,
    custom401: 'Email or password is incorrect.',
  });
  setToken(data.token);
  return data;
}

export async function loginAsGuest(): Promise<AuthResponse> {
  const response = await clarFetch(`${API_BASE_URL}/auth/guest`, {
    method: 'POST',
  });
  const data = await handleResponse<AuthResponse>(response, {
    suppressAuthClear: true,
  });
  setToken(data.token);
  return data;
}

export async function loginWithGoogle(idToken: string): Promise<AuthResponse> {
  const response = await clarFetch(`${API_BASE_URL}/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_token: idToken }),
  });
  const data = await handleResponse<AuthResponse>(response, {
    suppressAuthClear: true,
    custom401: "Google couldn't verify that sign-in. Try again.",
  });
  setToken(data.token);
  return data;
}

export async function getMe(): Promise<MeResponse> {
  const response = await clarFetch(`${API_BASE_URL}/auth/me`, {
    headers: authHeaders(),
  });
  return handleResponse<MeResponse>(response);
}

export async function logoutUser(): Promise<void> {
  const token = getToken();
  try {
    if (token) {
      await clarFetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  } catch {
    // Stateless JWT: client deletion completes logout even if offline
  } finally {
    clearToken();
  }
}

export function logout() {
  void logoutUser();
}

// =====================
// CORE SIMULATE & CATEGORIES
// =====================

export async function simulate(request: SimulateRequest): Promise<SimulateResponse> {
  const response = await clarFetch(`${API_BASE_URL}/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify(request),
  });
  return handleResponse<SimulateResponse>(response);
}

export async function simulateGuest(
  request: Partial<GuestSimulateRequest> & { amount: number; category: string }
): Promise<SimulateResponse> {
  const response = await clarFetch(`${API_BASE_URL}/simulate/guest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      is_essential: false,
      monthly_hours: 160,
      similar_last_30d: 0,
      similar_count_30d: 0,
      ...request,
    }),
  });
  return handleResponse<SimulateResponse>(response, { suppressAuthClear: true });
}

export async function getCategories(): Promise<Category[]> {
  const response = await clarFetch(`${API_BASE_URL}/categories`);
  return handleResponse<Category[]>(response, { suppressAuthClear: true });
}

// =====================
// DECISIONS (5 endpoints)
// =====================

export async function getDecisions(
  params: DecisionQueryParams = {}
): Promise<DecisionsListResponse> {
  const sp = new URLSearchParams();
  if (params.month) sp.set('month', params.month);
  if (params.date_from) sp.set('date_from', params.date_from);
  if (params.date_to) sp.set('date_to', params.date_to);
  if (params.verdict) sp.set('verdict', params.verdict);
  if (params.category) sp.set('category', params.category);
  if (typeof params.limit === 'number') sp.set('limit', String(params.limit));
  if (typeof params.offset === 'number') sp.set('offset', String(params.offset));
  const qs = sp.toString();
  const response = await clarFetch(`${API_BASE_URL}/decisions${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(),
  });
  return handleResponse<DecisionsListResponse>(response);
}

export async function getDecisionById(id: string): Promise<DecisionLogEntry> {
  const response = await clarFetch(
    `${API_BASE_URL}/decisions/${encodeURIComponent(id)}`,
    {
      headers: authHeaders(),
    }
  );
  return handleResponse<DecisionLogEntry>(response);
}

export async function recordDecisionOutcome(
  decisionId: string,
  outcome: ApiOutcome
): Promise<OutcomeResponse> {
  const response = await clarFetch(
    `${API_BASE_URL}/decisions/${encodeURIComponent(decisionId)}/outcome`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify({ outcome }),
    }
  );
  return handleResponse<OutcomeResponse>(response);
}

export async function exportDecisionsCsv(
  params: DecisionsExportParams = {}
): Promise<Blob> {
  const sp = new URLSearchParams();
  if (params.month) sp.set('month', params.month);
  if (params.date_from) sp.set('date_from', params.date_from);
  if (params.date_to) sp.set('date_to', params.date_to);
  if (params.verdict) sp.set('verdict', params.verdict);
  if (params.category) sp.set('category', params.category);
  const qs = sp.toString();
  const response = await clarFetch(
    `${API_BASE_URL}/decisions/export/csv${qs ? `?${qs}` : ''}`,
    {
      headers: authHeaders(),
    }
  );
  if (response.status === 401 || response.status === 403) {
    clearToken();
    throw new APIError(response.status, 'Session expired. Please sign in again.');
  }
  if (!response.ok) {
    throw new APIError(response.status, 'Could not export CSV right now.');
  }
  return response.blob();
}

export async function deleteDecision(
  decisionId: string
): Promise<{ ok: boolean; deleted_id: string }> {
  const response = await clarFetch(
    `${API_BASE_URL}/decisions/${encodeURIComponent(decisionId)}`,
    {
      method: 'DELETE',
      headers: authHeaders(),
    }
  );
  return handleResponse<{ ok: boolean; deleted_id: string }>(response);
}

// =====================
// DASHBOARD & INSIGHTS
// =====================

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const response = await clarFetch(`${API_BASE_URL}/dashboard/summary`, {
    headers: authHeaders(),
  });
  return handleResponse<DashboardSummary>(response);
}

export async function getMonthlyInsights(
  monthOrParams?: string | InsightsQueryParams
): Promise<MonthlyInsights> {
  const sp = new URLSearchParams();
  if (typeof monthOrParams === 'string') {
    if (monthOrParams) sp.set('month', monthOrParams);
  } else if (monthOrParams) {
    if (monthOrParams.month) sp.set('month', monthOrParams.month);
    if (monthOrParams.date_from) sp.set('date_from', monthOrParams.date_from);
    if (monthOrParams.date_to) sp.set('date_to', monthOrParams.date_to);
  }
  const qs = sp.toString();
  const response = await clarFetch(
    `${API_BASE_URL}/insights/monthly${qs ? `?${qs}` : ''}`,
    {
      headers: authHeaders(),
    }
  );
  return handleResponse<MonthlyInsights>(response);
}

// =====================
// GOALS (5 endpoints)
// =====================

export async function getGoals(): Promise<GoalResponse[]> {
  const response = await clarFetch(`${API_BASE_URL}/goals`, {
    headers: authHeaders(),
  });
  return handleResponse<GoalResponse[]>(response);
}

export async function createGoal(payload: GoalCreateRequest): Promise<GoalResponse> {
  const response = await clarFetch(`${API_BASE_URL}/goals`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<GoalResponse>(response);
}

export async function updateGoal(
  goalId: string,
  payload: GoalUpdateRequest
): Promise<GoalResponse> {
  const response = await clarFetch(
    `${API_BASE_URL}/goals/${encodeURIComponent(goalId)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify(payload),
    }
  );
  return handleResponse<GoalResponse>(response);
}

export async function deleteGoal(
  goalId: string
): Promise<{ ok: boolean; deleted_id: string }> {
  const response = await clarFetch(
    `${API_BASE_URL}/goals/${encodeURIComponent(goalId)}`,
    {
      method: 'DELETE',
      headers: authHeaders(),
    }
  );
  return handleResponse<{ ok: boolean; deleted_id: string }>(response);
}

export async function getGoalImpact(goalId: string): Promise<GoalImpactResponse> {
  const response = await clarFetch(
    `${API_BASE_URL}/goals/${encodeURIComponent(goalId)}/impact`,
    {
      headers: authHeaders(),
    }
  );
  return handleResponse<GoalImpactResponse>(response);
}

// =====================
// PROFILE & PRIVACY (4 endpoints)
// =====================

export async function getProfile(): Promise<ProfileResponse> {
  const response = await clarFetch(`${API_BASE_URL}/profile`, {
    headers: authHeaders(),
  });
  return handleResponse<ProfileResponse>(response);
}

export async function updateProfile(
  payload: ProfileUpdateRequest
): Promise<ProfileResponse> {
  const response = await clarFetch(`${API_BASE_URL}/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<ProfileResponse>(response);
}

export async function exportProfileData(): Promise<Record<string, unknown>> {
  const response = await clarFetch(`${API_BASE_URL}/profile/export`, {
    headers: authHeaders(),
  });
  return handleResponse<Record<string, unknown>>(response);
}

export async function deleteAccountData(): Promise<{ ok: boolean; deleted: boolean }> {
  const response = await clarFetch(`${API_BASE_URL}/profile/delete`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  const data = await handleResponse<{ ok: boolean; deleted: boolean }>(response);
  clearToken();
  return data;
}

// =====================
// SANDBOX / PRACTICE (4 endpoints)
// =====================

export async function computeSandbox(
  payload: Partial<SandboxComputeRequest>
): Promise<SandboxComputeResponse> {
  const response = await clarFetch(`${API_BASE_URL}/sandbox/compute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: 'delay_purchase',
      amount: 0,
      category: 'other',
      monthly_income: 0,
      monthly_saving: 0,
      ...payload,
    }),
  });
  return handleResponse<SandboxComputeResponse>(response, {
    suppressAuthClear: true,
  });
}

export async function saveSandboxScenario(
  payload: SandboxSaveRequest
): Promise<SandboxItemResponse> {
  const response = await clarFetch(`${API_BASE_URL}/sandbox/save`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<SandboxItemResponse>(response);
}

export async function getSandboxScenarios(): Promise<SandboxItemResponse[]> {
  const response = await clarFetch(`${API_BASE_URL}/sandbox`, {
    headers: authHeaders(),
  });
  return handleResponse<SandboxItemResponse[]>(response);
}

export async function deleteSandboxScenario(
  scenarioId: string
): Promise<{ ok: boolean; deleted_id: string }> {
  const response = await clarFetch(
    `${API_BASE_URL}/sandbox/${encodeURIComponent(scenarioId)}`,
    {
      method: 'DELETE',
      headers: authHeaders(),
    }
  );
  return handleResponse<{ ok: boolean; deleted_id: string }>(response);
}

// =====================
// BENCHMARKS & HEALTH (8 endpoints)
// =====================

export async function getBenchmarkGold(
  amount = 10000
): Promise<BenchmarkGoldResponse> {
  const response = await clarFetch(
    `${API_BASE_URL}/benchmarks/gold?amount=${encodeURIComponent(String(amount))}`
  );
  return handleResponse<BenchmarkGoldResponse>(response, { suppressAuthClear: true });
}

export async function getBenchmarkFd(
  amount = 10000,
  years = 1
): Promise<BenchmarkFdResponse> {
  const response = await clarFetch(
    `${API_BASE_URL}/benchmarks/fd?amount=${encodeURIComponent(String(amount))}&years=${encodeURIComponent(String(years))}`
  );
  return handleResponse<BenchmarkFdResponse>(response, { suppressAuthClear: true });
}

export async function getTimeCost(
  amount: number,
  hourlyIncome?: number,
  monthlyIncome?: number
): Promise<BenchmarkTimeCostResponse> {
  const sp = new URLSearchParams({ amount: String(amount) });
  if (hourlyIncome && hourlyIncome > 0) sp.set('hourly', String(hourlyIncome));
  if (monthlyIncome && monthlyIncome > 0) {
    sp.set('monthly_income', String(monthlyIncome));
  }
  const response = await clarFetch(`${API_BASE_URL}/benchmarks/time-cost?${sp.toString()}`);
  return handleResponse<BenchmarkTimeCostResponse>(response, {
    suppressAuthClear: true,
  });
}

export async function getBenchmarkAlternatives(
  amount: number
): Promise<BenchmarkAlternativesResponse> {
  const response = await clarFetch(
    `${API_BASE_URL}/benchmarks/alternatives?amount=${encodeURIComponent(String(amount))}`
  );
  return handleResponse<BenchmarkAlternativesResponse>(response, {
    suppressAuthClear: true,
  });
}

export async function getBenchmarkFestivals(): Promise<BenchmarkFestivalsResponse> {
  const response = await clarFetch(`${API_BASE_URL}/benchmarks/festivals`);
  return handleResponse<BenchmarkFestivalsResponse>(response, {
    suppressAuthClear: true,
  });
}

export async function getBenchmarkCurrency(
  amount = 1000
): Promise<BenchmarkCurrencyResponse> {
  const response = await clarFetch(
    `${API_BASE_URL}/benchmarks/currency?amount=${encodeURIComponent(String(amount))}`
  );
  return handleResponse<BenchmarkCurrencyResponse>(response, {
    suppressAuthClear: true,
  });
}

export async function getBenchmarkSources(): Promise<BenchmarkSourcesResponse> {
  const response = await clarFetch(`${API_BASE_URL}/benchmarks/sources`);
  return handleResponse<BenchmarkSourcesResponse>(response, {
    suppressAuthClear: true,
  });
}

export async function getApiHealth(): Promise<HealthResponse> {
  const response = await clarFetch(`${API_BASE_URL}/health`);
  return handleResponse<HealthResponse>(response, { suppressAuthClear: true });
}
