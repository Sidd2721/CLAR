'use client';

import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { Persona } from '@/lib/api/client';

interface PersonaContextValue {
  persona: Persona;
  setPersona: (persona: Persona) => void;
  togglePersona: () => void;
}

const PersonaContext = createContext<PersonaContextValue | undefined>(undefined);

const PERSONA_STORAGE_KEY = 'clar_persona';

function getInitialPersona(): Persona {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(PERSONA_STORAGE_KEY);
    if (stored === 'senior' || stored === 'aspirant') {
      return stored;
    }
  }
  return 'aspirant'; // Default persona
}

export function PersonaProvider({ children }: { children: ReactNode }) {
  const [persona, setPersonaState] = useState<Persona>(getInitialPersona);

  const setPersona = useCallback((newPersona: Persona) => {
    setPersonaState(newPersona);
    if (typeof window !== 'undefined') {
      localStorage.setItem(PERSONA_STORAGE_KEY, newPersona);
    }
  }, []);

  const togglePersona = useCallback(() => {
    setPersona(persona === 'senior' ? 'aspirant' : 'senior');
  }, [persona, setPersona]);

  return (
    <PersonaContext.Provider value={{ persona, setPersona, togglePersona }}>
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
