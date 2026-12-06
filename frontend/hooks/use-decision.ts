'use client';

import { useState, useCallback } from 'react';
import {
  simulate,
  simulateGuest,
  APIError,
  getToken,
  type SimulateRequest,
  type SimulateResponse,
} from '@/lib/api/client';

interface UseDecisionOptions {
  useGuest?: boolean;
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
  const { useGuest = false } = options;

  const [decision, setDecision] = useState<SimulateResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitIntent = useCallback(
    async (request: SimulateRequest) => {
      setIsLoading(true);
      setError(null);
      setDecision(null);

      try {
        const token = getToken();
        const response =
          token && !useGuest
            ? await simulate(request)
            : await simulateGuest(request);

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
    [useGuest]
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
