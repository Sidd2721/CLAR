import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isValid,
  parseISO,
  startOfMonth,
  subMonths,
} from 'date-fns';

const istFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const inDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const inShortFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
});

/** Today's YYYY-MM-DD in Asia/Kolkata (IST). */
export function todayIST(): string {
  return istFormatter.format(new Date());
}

/** Validate strict YYYY-MM-DD string and ensure it represents a real calendar date. */
export function isValidISODate(raw: string | null | undefined): raw is string {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const parsed = parseISO(raw);
  if (!isValid(parsed)) return false;
  return format(parsed, 'yyyy-MM-dd') === raw;
}

/** Parse YYYY-MM-DD into a local Date without UTC-shift bugs. */
export function parseISODate(iso: string): Date {
  return parseISO(iso);
}

/** Format Date to YYYY-MM-DD. */
export function toISODate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

/** Format YYYY-MM-DD as "7 Dec 2026" (en-IN). */
export function formatDateIN(iso: string): string {
  if (!isValidISODate(iso)) return iso;
  return inDateFormatter.format(parseISO(iso));
}

/** Format YYYY-MM-DD as "10 Dec" (en-IN). */
export function formatDateShortIN(iso: string): string {
  if (!isValidISODate(iso)) return iso;
  return inShortFormatter.format(parseISO(iso));
}

export function addDaysIST(iso: string, days: number): string {
  return toISODate(addDays(parseISO(iso), days));
}

export function endOfMonthIST(iso: string): string {
  return toISODate(endOfMonth(parseISO(iso)));
}

export function startOfMonthIST(iso: string): string {
  return toISODate(startOfMonth(parseISO(iso)));
}

export function lastMonthRangeIST(todayIso: string): { from: string; to: string } {
  const prev = subMonths(parseISO(todayIso), 1);
  return {
    from: toISODate(startOfMonth(prev)),
    to: toISODate(endOfMonth(prev)),
  };
}

export function daysBetweenIST(fromIso: string, toIso: string): number {
  return differenceInCalendarDays(parseISO(toIso), parseISO(fromIso));
}
