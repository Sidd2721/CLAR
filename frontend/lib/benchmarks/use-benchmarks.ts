import { useEffect, useState } from 'react';
import { API_BASE_URL } from '@/lib/api/client';

/* -------------------- Types -------------------- */

export type BenchmarkData = {
  fd?: string;
  gold?: string;
  festival?: string;
  time?: string;
};

type BenchmarkAPIResponse = {
  benchmarks: BenchmarkData;
};

/* -------------------- Hook -------------------- */

export function useBenchmarks(
  amount: number | null,
  hourlyIncome?: number
) {
  const [data, setData] = useState<BenchmarkData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    /* ✅ Only skip when amount is truly null */
    if (amount === null || amount <= 0) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set('amount', String(amount));

    if (
      typeof hourlyIncome === 'number' &&
      !Number.isNaN(hourlyIncome) &&
      hourlyIncome > 0
    ) {
      params.set('income', String(hourlyIncome));
    }

    fetch(`${API_BASE_URL}/benchmarks?${params.toString()}`)
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json() as Promise<BenchmarkAPIResponse>;
      })
      .then(json => {
        if (!cancelled) {
          setData(json.benchmarks ?? null);
        }
      })
      .catch(err => {
        if (!cancelled) {
          console.error('[useBenchmarks]', err);
          setError('Failed to load benchmarks');
          setData(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [amount, hourlyIncome]);

  return { data, loading, error };
}
