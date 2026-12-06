// Persona configuration - affects PRESENTATION ONLY, never decisions
import type { Decision, Persona } from './api/client';

interface PersonaConfig {
  name: string;
  description: string;
  decisionLabels: Record<Decision, string>;
  decisionDescriptions: Record<Decision, string>;
  encouragement: string;
  greeting: string;
}

export const personas: Record<Persona, PersonaConfig> = {
  senior: {
    name: 'Experienced',
    description: 'Clear, direct guidance with practical wisdom',
    greeting: 'Welcome back. Let us review your spending intent.',
    encouragement: 'Every mindful decision strengthens your financial foundation.',
    decisionLabels: {
      ALLOW: 'Proceed with Confidence',
      WARN: 'Consider Carefully',
      REFLECT: 'Pause and Reflect',
    },
    decisionDescriptions: {
      ALLOW: 'This spending aligns with your current financial situation.',
      WARN: 'This expense warrants additional consideration before proceeding.',
      REFLECT: 'We recommend taking time to evaluate this decision further.',
    },
  },
  aspirant: {
    name: 'Growth-Focused',
    description: 'Encouraging tone with a focus on building good habits',
    greeting: 'Hey there! Ready to make a smart spending choice?',
    encouragement: 'You are building great habits one decision at a time!',
    decisionLabels: {
      ALLOW: 'Looks Good!',
      WARN: 'Think It Over',
      REFLECT: 'Take a Moment',
    },
    decisionDescriptions: {
      ALLOW: 'This fits well with your goals. Go for it!',
      WARN: 'This might be worth a second thought before you decide.',
      REFLECT: 'Let us slow down and think about this one together.',
    },
  },
  family: {
    name: 'Family',
    description: 'Balanced household perspective for shared priorities',
    greeting: 'Check how this spend fits your household priorities.',
    encouragement: 'Shared clarity today protects tomorrow’s family plans.',
    decisionLabels: {
      ALLOW: 'Fits Household Plan',
      WARN: 'Review Against Priorities',
      REFLECT: 'Discuss & Pause',
    },
    decisionDescriptions: {
      ALLOW: 'This fits comfortably within your stated household context.',
      WARN: 'Worth weighing against upcoming household commitments.',
      REFLECT: 'This spend may strain shared goals or monthly buffers.',
    },
  },
};

export function getPersonaConfig(persona: Persona): PersonaConfig {
  return personas[persona];
}
