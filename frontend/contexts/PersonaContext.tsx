'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { Decision, Persona } from '@/lib/api/client';

export interface PersonaConfig {
  id: Persona;
  name: string;
  description: string;
  greeting: string;
  encouragement: string;
  decisionLabels: Record<Decision, string>;
  decisionDescriptions: Record<Decision, string>;
}

export const personas: Record<Persona, PersonaConfig> = {
  aspirant: {
    id: 'aspirant',
    name: 'Aspirant',
    description: 'Growth-focused guidance for building steady habits',
    greeting: 'Check a spend before you pay',
    encouragement: 'This is a suggestion. The decision is yours.',
    decisionLabels: {
      ALLOW: 'Looks fine',
      WARN: 'Think twice',
      REFLECT: 'Pause and reconsider',
    },
    decisionDescriptions: {
      ALLOW: 'This spend fits your current income and spending pace.',
      WARN: 'A few signals suggest taking a closer look before paying.',
      REFLECT: 'Multiple signals indicate this may delay your active priorities.',
    },
  },
  senior: {
    id: 'senior',
    name: 'Senior',
    description: 'Steady, capital-preserving perspective',
    greeting: 'Review this spending intent calmly',
    encouragement: 'This is a suggestion. The decision is yours.',
    decisionLabels: {
      ALLOW: 'Looks fine',
      WARN: 'Think twice',
      REFLECT: 'Pause and reconsider',
    },
    decisionDescriptions: {
      ALLOW: 'This expense aligns with a steady monthly budget.',
      WARN: 'This expense warrants a careful look before proceeding.',
      REFLECT: 'Taking a pause here helps protect your monthly buffer.',
    },
  },
  family: {
    id: 'family',
    name: 'Family',
    description: 'Balanced household perspective for shared priorities',
    greeting: 'See how this fits your household priorities',
    encouragement: 'This is a suggestion. The decision is yours.',
    decisionLabels: {
      ALLOW: 'Looks fine',
      WARN: 'Think twice',
      REFLECT: 'Pause and reconsider',
    },
    decisionDescriptions: {
      ALLOW: 'This fits comfortably within your stated household context.',
      WARN: 'Worth weighing against upcoming household commitments.',
      REFLECT: 'This spend may strain shared goals or monthly buffers.',
    },
  },
};

export function getPersonaConfig(persona: Persona): PersonaConfig {
  return personas[persona] ?? personas.aspirant;
}

interface PersonaContextValue {
  persona: Persona;
  personaConfig: PersonaConfig;
  setPersona: (persona: Persona) => void;
  cyclePersona: () => void;
}

const PersonaContext = createContext<PersonaContextValue | undefined>(undefined);

export function PersonaProvider({ children }: { children: ReactNode }) {
  const [persona, setPersonaState] = useState<Persona>('aspirant');

  const setPersona = useCallback((nextPersona: Persona) => {
    setPersonaState(nextPersona);
  }, []);

  const cyclePersona = useCallback(() => {
    const order: Persona[] = ['aspirant', 'senior', 'family'];
    const next = order[(order.indexOf(persona) + 1) % order.length];
    setPersona(next);
  }, [persona, setPersona]);

  return (
    <PersonaContext.Provider
      value={{
        persona,
        personaConfig: getPersonaConfig(persona),
        setPersona,
        cyclePersona,
      }}
    >
      {children}
    </PersonaContext.Provider>
  );
}

export function usePersona() {
  const context = useContext(PersonaContext);
  if (context === undefined) {
    throw new Error('usePersona must be used within a PersonaProvider');
  }
  return context;
}
