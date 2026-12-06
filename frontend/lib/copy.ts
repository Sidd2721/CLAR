import type { Decision } from '@/lib/api/client';

export const CLAR_VERSION = '2.0.0';

export const VERDICT_EXPLAINERS: Record<Decision, string> = {
  ALLOW:
    'Looks fine means none of the five checks raised a major flag against your stated numbers.',
  WARN:
    'Think twice means a few of our checks flagged this spend. It is not a rule against buying.',
  REFLECT:
    'Pause and reconsider means several checks flagged a noticeable trade-off against your time, budget, or active goal.',
};

export interface RuleExplanation {
  title: string;
  explanation: string;
}

/**
 * Plain-language rule explanations derived directly from backend/reasoning/engine.py.
 * Matches rule checks without inventing undisclosed thresholds.
 */
export function explainReasonSentence(sentence: string): RuleExplanation {
  const lower = sentence.toLowerCase();
  if (lower.includes('similar spends') || lower.includes('similar purchases')) {
    return {
      title: 'Recent category pace',
      explanation:
        'CLAR compares how many similar non-essential spends you logged over the last 30 days and their share of your monthly income. Essential categories skip this check.',
    };
  }
  if (lower.includes('small recurring spends')) {
    return {
      title: 'Small spends over a year',
      explanation:
        'CLAR multiplies your monthly small recurring spends by twelve so everyday leaks stay visible alongside larger purchases.',
    };
  }
  if (lower.includes('hours of your work')) {
    return {
      title: 'Work hours needed',
      explanation:
        'CLAR divides the purchase amount by your hourly earnings (or monthly income divided by monthly hours) to express the price in work time.',
    };
  }
  if (lower.includes('discretionary budget')) {
    return {
      title: 'Flexible budget share',
      explanation:
        'CLAR checks how much of your monthly flexible budget this single non-essential purchase uses.',
    };
  }
  if (lower.includes('delays ') && lower.includes('months')) {
    return {
      title: 'Active savings goal timeline',
      explanation:
        'CLAR compares how many months remain on your active savings goal today versus adding this amount to what you still need to save.',
    };
  }
  if (lower.includes('reference only')) {
    return {
      title: 'Reference context',
      explanation:
        'Gold and fixed-deposit illustrations carry zero verdict weight. They show what the same rupees equal as reference benchmarks.',
    };
  }
  return {
    title: 'Deterministic rule check',
    explanation:
      'CLAR evaluates the same five rules against the numbers on your profile every time, with no hidden randomness.',
  };
}

export const COPY = {
  guestBanner:
    "You're in guest mode. Checks aren't saved to an account until you sign in.",
  exampleNumbersBanner:
    'This check used example numbers (₹40,000 a month). Add yours for an accurate result.',
  practiceBanner:
    'Practice mode. Checks and sliders here never save to your real spending history.',
  suggestionReminder: 'This is a suggestion. The decision is yours.',
  auth: {
    googleUnavailable:
      "Google sign-in isn't available right now. Use email or continue as guest.",
    googleInvalid: "Google couldn't verify that sign-in. Try again.",
    googleBlocked:
      "Google sign-in didn't load. It may be blocked by your browser. Use email or continue as guest.",
    loginInvalid: 'Email or password is incorrect.',
    registerConflict: 'An account with this email already exists. Sign in instead.',
    signedOut: 'Signed out.',
    sessionExpired:
      "You've been signed out. Sign in to keep your checks. Your draft is saved.",
    draftRestored: 'Welcome back. Your draft is ready.',
  },
  errors: {
    unreachable: "Couldn't reach CLAR. Check your connection and try again.",
    coldStart: 'Waking things up. This can take up to 30 seconds on the first visit.',
    offline: "You're offline. Your draft is saved.",
    backOnline: "You're back online.",
    serverError: 'Something went wrong on our side. Try again.',
    benchmarkUnavailable: 'Unavailable right now',
  },
  howClarDecides: {
    title: 'How CLAR decides',
    points: [
      'Deterministic five-rule engine: identical inputs always produce the identical verdict and reasons.',
      'Essential categories (rent, utilities, groceries, health, education) cap Pause and reconsider to Think twice with calm wording.',
      'Reference benchmarks (gold and fixed deposits) carry zero weight and never change a verdict.',
      'CLAR never connects to bank accounts, never moves money, and never tracks background transactions.',
    ],
  },
} as const;
