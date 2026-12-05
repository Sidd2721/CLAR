// CLAR API Client — Single source of truth for backend communication

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api';

// =====================
// Types
// =====================

export type Decision = 'ALLOW' | 'WARN' | 'REFLECT';
export type Persona = 'senior' | 'aspirant';
export type Category =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'utilities'
  | 'health'
  | 'other';

export interface SimulateRequest {
  amount: number;
  category: Category;
  persona: Persona;
  daily_spend_count: number;
  monthly_micro_spend_total: number;
  monthly_income: number;
  hourly_income: number;
  goal_active: boolean;
}

export interface SimulateResponse {
  decision: Decision;
  reasons: string[];
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface DecisionLogEntry {
  id: string;
  amount: number;
  category: Category;
  decision: Decision;
  created_at: string;
}

// =====================
// Token management
// =====================

let accessToken: string | null = null;

export function setToken(token: string | null) {
  accessToken = token;
  if (token) {
    localStorage.setItem('clar_token', token);
  } else {
    localStorage.removeItem('clar_token');
  }
}

export function getToken(): string | null {
  if (!accessToken && typeof window !== 'undefined') {
    accessToken = localStorage.getItem('clar_token');
  }
  return accessToken;
}

export function clearToken() {
  accessToken = null;
  localStorage.removeItem('clar_token');
}

// =====================
// Error handling
// =====================

export class APIError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'APIError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (response.status === 401 || response.status === 403) {
    clearToken();
    throw new APIError(response.status, 'Session expired. Please login again.');
  }

  if (response.status === 422) {
    throw new APIError(response.status, 'Invalid input. Please review your data.');
  }

  if (!response.ok) {
    throw new APIError(
      response.status,
      'Decision temporarily unavailable. Please try again.'
    );
  }

  return response.json();
}

// =====================
// AUTH — Google / Dev Token
// =====================

/**
 * Login using Google ID token OR DEV token
 */
export async function loginWithToken(
  idToken: string
): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: idToken }),
  });

  const data = await handleResponse<LoginResponse>(response);
  setToken(data.access_token);
  return data;
}

export function logout() {
  clearToken();
}

// =====================
// CORE DECISION API
// =====================

export async function simulate(
  request: SimulateRequest
): Promise<SimulateResponse> {
  const token = getToken();
  if (!token) {
    throw new APIError(401, 'Not authenticated');
  }

  const response = await fetch(`${API_BASE_URL}/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(request),
  });

  return handleResponse<SimulateResponse>(response);
}

// =====================
// SANDBOX (DEMO MODE)
// =====================

export async function sandboxSimulate(
  request: SimulateRequest
): Promise<SimulateResponse> {
  const token = getToken();
  if (!token) {
    throw new APIError(401, 'Not authenticated');
  }

  const response = await fetch(`${API_BASE_URL}/sandbox/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(request),
  });

  return handleResponse<SimulateResponse>(response);
}

export async function getSandboxLedger(): Promise<DecisionLogEntry[]> {
  const token = getToken();
  if (!token) {
    throw new APIError(401, 'Not authenticated');
  }

  const response = await fetch(`${API_BASE_URL}/sandbox/ledger`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return handleResponse<DecisionLogEntry[]>(response);
}

export async function getDecisions(): Promise<DecisionLogEntry[]> {
  const token = getToken();
  if (!token) throw new APIError(401, 'Not authenticated');

  const response = await fetch(`${API_BASE_URL}/decisions`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return handleResponse<DecisionLogEntry[]>(response);
}

export interface MonthlyInsights {
  year: number;
  month: number;
  total: number;
  allow: number;
  warn: number;
  reflect: number;
  mindful_rate: number;
}

export async function getMonthlyInsights(year: number, month: number) {
  const token = getToken();
  if (!token) throw new APIError(401, 'Not authenticated');

  const response = await fetch(
    `${API_BASE_URL}/insights?year=${year}&month=${month}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return handleResponse(response);
}

export async function interpretSpend(
  amount: number,
  hourlyIncome: number
) {
  const res = await fetch(
    `/api/benchmark/interpret?amount=${amount}&hourly_income=${hourlyIncome}`,
    { method: 'POST' }
  );

  if (!res.ok) throw new Error('Benchmark failed');
  return res.json();
}
// -------------------- Alignment: Time Cost --------------------

export async function getTimeCost(
  amount: number,
  hourlyIncome: number
) {
  const token = localStorage.getItem('clar_token');

  const res = await fetch(
    `/api/benchmarks/time-cost?amount=${amount}&hourly_income=${hourlyIncome}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : '',
      },
    }
  );

  if (!res.ok) {
    throw new Error('Failed to fetch time cost');
  }

  return res.json();
}

