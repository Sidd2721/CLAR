'use client';

import { useState, useCallback } from 'react';
import {
  simulate,
  sandboxSimulate,
  APIError,
  getToken,
} from '@/lib/api/client';
import type { SimulateRequest, SimulateResponse, Persona } from '@/lib/api/client';

interface UseDecisionOptions {
  useSandbox?: boolean;
}

interface UseDecisionResult {
  decision: SimulateResponse | null;
  isLoading: boolean;
  error: string | null;
  submitIntent: (request: SimulateRequest) => Promise<void>;
  reset: () => void;
}

export function useDecision(
  options: UseDecisionOptions = {}
): UseDecisionResult {
  // 🔒 Sandbox should be explicit, not default
  const { useSandbox = false } = options;

  const [decision, setDecision] = useState<SimulateResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitIntent = useCallback(
    async (request: SimulateRequest) => {
      setIsLoading(true);
      setError(null);
      setDecision(null);

      try {
        // 🔐 Auth guard (fail fast)
        const token = getToken();
        if (!token) {
          throw new APIError(401, 'Please login to continue.');
        }

        const simulateFn = useSandbox ? sandboxSimulate : simulate;
        const response = await simulateFn(request);

        setDecision(response);
      } catch (err) {
        if (err instanceof APIError) {
          setError(err.message);
        } else {
          setError('Decision temporarily unavailable. Please try again.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [useSandbox]
  );

  const reset = useCallback(() => {
    setDecision(null);
    setError(null);
  }, []);

  return {
    decision,
    isLoading,
    error,
    submitIntent,
    reset,
  };
}

// =======================
// Intent Builder (SAFE DEFAULTS)
// =======================

export function useIntentBuilder(persona: Persona) {
  const buildRequest = useCallback(
    (
      amount: number,
      category: SimulateRequest['category'],
      context?: Partial<Omit<SimulateRequest, 'amount' | 'category' | 'persona'>>
    ): SimulateRequest => {
      return {
        amount,
        category,
        persona,
        daily_spend_count: context?.daily_spend_count ?? 3,
        monthly_micro_spend_total: context?.monthly_micro_spend_total ?? 2000,
        monthly_income: context?.monthly_income ?? 30000,
        hourly_income: context?.hourly_income ?? 200,
        goal_active: context?.goal_active ?? true,
      };
    },
    [persona]
  );

  return { buildRequest };
}
