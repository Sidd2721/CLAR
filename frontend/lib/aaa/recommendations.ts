/* -----------------------------------------------------
   AAA – Allocation Alternatives
   Purpose:
   Reframe money as energy, time, and potential.
   This file is UI-only and deterministic.
----------------------------------------------------- */

export type Alternative = {
  icon: string;
  label: string;
};

/* -------- Internal helpers -------- */

type Tier = {
  max: number;
  alternatives: Alternative[];
};

/* -------- Allocation tiers -------- */

const TIERS: Tier[] = [
  {
    max: 300,
    alternatives: [
      { icon: '📚', label: '1 short learning session' },
      { icon: '☕', label: '2 calm breaks' },
      { icon: '⏳', label: '30 minutes of free time' },
    ],
  },
  {
    max: 1000,
    alternatives: [
      { icon: '📘', label: '3 online lessons' },
      { icon: '🍲', label: '4 home-cooked meals' },
      { icon: '🧘', label: '2 wellness sessions' },
    ],
  },
  {
    max: Infinity,
    alternatives: [
      { icon: '🎓', label: '1 skill upgrade course' },
      { icon: '🏃', label: '1 month fitness habit' },
      { icon: '⏳', label: '6 hours of reclaimed time' },
    ],
  },
];

/* -----------------------------------------------------
   Public API
----------------------------------------------------- */

export function getAlternatives(amount: number): Alternative[] {
  if (!Number.isFinite(amount) || amount <= 0) {
    return [];
  }

  const tier = TIERS.find(t => amount <= t.max);
  return tier ? tier.alternatives : [];
}
