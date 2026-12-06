import type { Category, Decision } from '@/lib/api/client';

export const CANONICAL_CATEGORIES: Category[] = [
  'food',
  'shopping',
  'travel',
  'entertainment',
  'utilities',
  'transport',
  'health',
  'other',
  'rent',
  'groceries',
  'education',
];

export const ESSENTIAL_CATEGORIES: Category[] = [
  'rent',
  'utilities',
  'health',
  'groceries',
  'education',
];

export const CATEGORY_META: Record<
  Category,
  { label: string; shortLabel: string; description: string; isEssential?: boolean }
> = {
  food: {
    label: 'Food & dining',
    shortLabel: 'Food',
    description: 'Meals, coffee, takeaway, delivery',
  },
  shopping: {
    label: 'Shopping',
    shortLabel: 'Shopping',
    description: 'Clothing, gadgets, home items',
  },
  travel: {
    label: 'Travel',
    shortLabel: 'Travel',
    description: 'Trips, flights, hotels, stays',
  },
  entertainment: {
    label: 'Entertainment',
    shortLabel: 'Entertainment',
    description: 'Movies, events, subscriptions',
  },
  utilities: {
    label: 'Utilities & bills',
    shortLabel: 'Utilities',
    description: 'Power, internet, phone, gas',
    isEssential: true,
  },
  transport: {
    label: 'Transport',
    shortLabel: 'Transport',
    description: 'Fuel, metro, cabs, transit',
  },
  health: {
    label: 'Health',
    shortLabel: 'Health',
    description: 'Pharmacy, checkups, care',
    isEssential: true,
  },
  other: {
    label: 'Other',
    shortLabel: 'Other',
    description: 'Gifts, miscellaneous, one-off',
  },
  rent: {
    label: 'Rent & housing',
    shortLabel: 'Rent',
    description: 'Monthly rent, maintenance',
    isEssential: true,
  },
  groceries: {
    label: 'Groceries',
    shortLabel: 'Groceries',
    description: 'Daily staples, produce, household basics',
    isEssential: true,
  },
  education: {
    label: 'Education',
    shortLabel: 'Education',
    description: 'Courses, tuition, books, exams',
    isEssential: true,
  },
};

export const VERDICT_META: Record<
  Decision,
  {
    code: Decision;
    label: string;
    shortSummary: string;
  }
> = {
  ALLOW: {
    code: 'ALLOW',
    label: 'Looks fine',
    shortSummary: 'Fits within your income and current spending pace.',
  },
  WARN: {
    code: 'WARN',
    label: 'Think twice',
    shortSummary: 'A few signals suggest taking a closer look before paying.',
  },
  REFLECT: {
    code: 'REFLECT',
    label: 'Pause and reconsider',
    shortSummary: 'This spend asks for a longer pause against your priorities.',
  },
};

const inrIntegerFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatNumberIN(
  value: number,
  options?: { minimumFractionDigits?: number; maximumFractionDigits?: number }
): string {
  if (!Number.isFinite(value)) return '0';
  if (!options) {
    return inrIntegerFormatter.format(Math.round(value));
  }
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: options.minimumFractionDigits ?? 0,
    maximumFractionDigits: options.maximumFractionDigits ?? 2,
  }).format(value);
}

/**
 * Formats an INR amount consistently as "₹6,000" using en-IN grouping.
 */
export function formatINR(
  amount: number,
  options?: { decimals?: number }
): string {
  if (!Number.isFinite(amount)) return '₹0';
  const decimals = options?.decimals ?? 0;
  const abs = Math.abs(amount);
  const formatted =
    decimals > 0
      ? formatNumberIN(abs, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : inrIntegerFormatter.format(Math.round(abs));
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

/**
 * Formats an integer/decimal string while typing with en-IN grouping (no prefix).
 */
export function formatINREditable(raw: string): string {
  const cleaned = raw.replace(/[^0-9]/g, '');
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return '';
  return inrIntegerFormatter.format(num);
}

/**
 * Formats work hours into plain, consistent language.
 */
export function formatHours(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) {
    return '0 hours';
  }
  if (hours < 1) {
    const minutes = Math.max(1, Math.round(hours * 60));
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  }
  const rounded = Math.round(hours * 10) / 10;
  const display = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${display} ${rounded === 1 ? 'hour' : 'hours'}`;
}

/**
 * Formats work hours as working days (8-hour workday baseline).
 */
export function formatWorkdays(hours: number, hoursPerDay = 8): string {
  if (!Number.isFinite(hours) || hours <= 0 || hoursPerDay <= 0) {
    return '0 days';
  }
  const days = hours / hoursPerDay;
  if (days < 0.5) {
    return formatHours(hours);
  }
  const rounded = Math.round(days * 10) / 10;
  const display = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${display} ${rounded === 1 ? 'day' : 'days'} of your work`;
}

function parseApiDate(dateInput: string | Date | null | undefined): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return Number.isNaN(dateInput.getTime()) ? null : dateInput;
  }
  const trimmed = String(dateInput).trim();
  if (!trimmed) return null;
  const normalized =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed) &&
    !/(Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)
      ? `${trimmed}Z`
      : trimmed;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats a timestamp relative to now, falling back to "14 Nov 2026" for older dates.
 */
export function formatRelative(dateInput: string | Date | null | undefined): string {
  const date = parseApiDate(dateInput);
  if (!date) return 'Date unavailable';

  const now = Date.now();
  const diffMs = now - date.getTime();
  if (diffMs < 0) {
    return formatDateShort(date);
  }

  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`;
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;

  return formatDateShort(date);
}

export function formatDateShort(dateInput: string | Date | null | undefined): string {
  const date = parseApiDate(dateInput);
  if (!date) return 'Date unavailable';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthYear(year: number, month: number): string {
  const safeDate = new Date(year, Math.max(0, month - 1), 1);
  return safeDate.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatMonthName(year: number, month: number): string {
  const safeDate = new Date(year, Math.max(0, month - 1), 1);
  return safeDate.toLocaleDateString('en-IN', {
    month: 'long',
  });
}

/**
 * Formats a percentage value (0-100 scale) cleanly:
 * - <= 0 or non-finite -> "0%"
 * - 0 < v < 0.1 -> "<0.1%"
 * - 0.1 <= v < 10 -> one decimal place ("3.3%", "9.9%")
 * - v >= 10 -> integer ("19%", "100%")
 */
export function formatPct(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0%';
  if (value < 0.1) return '<0.1%';
  if (value < 10) {
    if (value >= 9.95) {
      return `${(Math.floor(value * 10 + 1e-9) / 10).toFixed(1)}%`;
    }
    return `${value.toFixed(1)}%`;
  }
  return `${Math.round(value)}%`;
}

export function formatPercent(value: number, _decimals?: number): string {
  return formatPct(value);
}
