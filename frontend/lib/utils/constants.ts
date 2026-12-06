// App-wide constants and fixed strings

export const APP_NAME = 'CLAR';
export const APP_TAGLINE = 'Think Before You Spend';
export const APP_DESCRIPTION = 'Pre-spend decision awareness system';

// API Configuration
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.example.com';

// Category options
export const CATEGORIES = [
  { value: 'food', label: 'Food & Dining' },
  { value: 'transport', label: 'Transportation' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'utilities', label: 'Utilities & Bills' },
  { value: 'health', label: 'Health & Wellness' },
  { value: 'other', label: 'Other' },
] as const;

// Category label lookup
export const CATEGORY_LABELS: Record<string, string> = {
  food: 'Food & Dining',
  transport: 'Transportation',
  shopping: 'Shopping',
  entertainment: 'Entertainment',
  utilities: 'Utilities & Bills',
  health: 'Health & Wellness',
  other: 'Other',
};

// Decision statuses
export const DECISION_LABELS = {
  ALLOW: 'Proceed',
  WARN: 'Consider',
  REFLECT: 'Pause',
} as const;

// Default financial context values
export const DEFAULT_CONTEXT = {
  daily_spend_count: 3,
  monthly_micro_spend_total: 2000,
  monthly_income: 30000,
  hourly_income: 200,
  goal_active: true,
} as const;

// Trust statements for landing page
export const TRUST_STATEMENTS = [
  {
    title: 'No Bank Access',
    description: 'We never connect to your bank accounts. Your financial data stays where it belongs - with you.',
  },
  {
    title: 'No Payments',
    description: 'We never process, block, or touch any money. CLAR is purely advisory - you remain in complete control.',
  },
  {
    title: 'No Tracking',
    description: 'We do not surveil your spending. Each simulation is independent - no behavioral profiling.',
  },
] as const;

// Feature highlights
export const FEATURES = [
  {
    title: 'Deterministic Decisions',
    description: 'Same input always gives the same output. No AI uncertainty, no black boxes.',
  },
  {
    title: 'Explainable Results',
    description: 'Every suggestion comes with clear, human-readable reasons you can understand.',
  },
  {
    title: 'Privacy-First Design',
    description: 'No persistent profiles, no behavioral tracking, no data monetization.',
  },
  {
    title: 'User Control',
    description: 'You provide the context, you receive the insight, you make the final call.',
  },
] as const;
