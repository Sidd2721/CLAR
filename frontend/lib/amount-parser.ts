export const MIN_AMOUNT_INR = 1;
export const MAX_AMOUNT_INR = 10_000_000;

export interface ParsedAmountResult {
  ok: boolean;
  value: number | null;
  usedShorthand: boolean;
  error?: string;
}

const SHORTHAND_RE = /^(\d+(?:\.\d+)?)\s*(k|thousand|l|lac|lacs|lakh|lakhs|cr|crore|crores)?$/i;

const MULTIPLIERS: Record<string, number> = {
  k: 1_000,
  thousand: 1_000,
  l: 100_000,
  lac: 100_000,
  lacs: 100_000,
  lakh: 100_000,
  lakhs: 100_000,
  cr: 10_000_000,
  crore: 10_000_000,
  crores: 10_000_000,
};

/**
 * Parses Indian rupee shorthand strings (e.g. "6k", "1.5l", "1.5 lakh", "2cr", "₹6,500")
 * into whole rupee integers bounded by [MIN_AMOUNT_INR, MAX_AMOUNT_INR].
 */
export function parseIndianAmount(raw: string): ParsedAmountResult {
  const cleaned = raw.replace(/[₹,\s]/g, '').trim();
  if (!cleaned) {
    return {
      ok: false,
      value: null,
      usedShorthand: false,
      error: 'Enter an amount of at least ₹1.',
    };
  }

  const match = SHORTHAND_RE.exec(cleaned);
  if (!match) {
    return {
      ok: false,
      value: null,
      usedShorthand: false,
      error: 'Enter a whole rupee amount or shorthand like 6k or 1.5l.',
    };
  }

  const numPart = Number(match[1]);
  const suffix = match[2]?.toLowerCase() ?? '';
  const usedShorthand = Boolean(suffix);

  if (!Number.isFinite(numPart) || numPart <= 0) {
    return {
      ok: false,
      value: null,
      usedShorthand,
      error: 'Enter an amount of at least ₹1.',
    };
  }

  if (!usedShorthand && match[1].includes('.')) {
    return {
      ok: false,
      value: null,
      usedShorthand: false,
      error: 'Enter whole rupees, or use shorthand like 1.5l.',
    };
  }

  const mult = suffix ? MULTIPLIERS[suffix] ?? 1 : 1;
  const scaled = numPart * mult;

  if (!Number.isFinite(scaled)) {
    return {
      ok: false,
      value: null,
      usedShorthand,
      error: 'That amount is too large to check.',
    };
  }

  // Guard floating-point multiplication noise like 1.15 * 100000
  const rounded = Math.round(scaled * 1000) / 1000;
  if (Math.abs(rounded - Math.round(rounded)) > 1e-6) {
    return {
      ok: false,
      value: null,
      usedShorthand,
      error: 'Shorthand must evaluate to whole rupees (e.g. 1.5l = ₹1,50,000).',
    };
  }

  const intVal = Math.round(rounded);
  if (intVal < MIN_AMOUNT_INR) {
    return {
      ok: false,
      value: null,
      usedShorthand,
      error: 'Enter an amount of at least ₹1.',
    };
  }
  if (intVal > MAX_AMOUNT_INR) {
    return {
      ok: false,
      value: null,
      usedShorthand,
      error: "That's above ₹1,00,00,000, the most CLAR can check.",
    };
  }

  return {
    ok: true,
    value: intVal,
    usedShorthand,
  };
}
