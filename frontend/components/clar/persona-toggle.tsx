'use client';

import { cn } from '@/lib/utils';
import type { Persona } from '@/lib/api/client';
import { personas, usePersona } from '@/contexts/PersonaContext';

interface PersonaToggleProps {
  value?: Persona;
  onChange?: (persona: Persona) => void;
}

const PERSONA_OPTIONS: Persona[] = ['aspirant', 'senior', 'family'];

export function PersonaToggle({ value, onChange }: PersonaToggleProps) {
  const ctx = usePersona();
  const activePersona = value ?? ctx.persona;
  const handleSelect = onChange ?? ctx.setPersona;

  return (
    <div className="flex flex-col gap-2 mb-6">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">
          Decision Profile Persona
        </span>
        <span className="text-xs text-muted-foreground">
          Saved to profile
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Decision profile persona"
        className="grid grid-cols-3 gap-1.5 p-1 bg-muted rounded-lg border border-border"
      >
        {PERSONA_OPTIONS.map((option) => {
          const selected = activePersona === option;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => handleSelect(option)}
              className={cn(
                'px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                selected
                  ? 'bg-card text-foreground shadow-xs border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {personas[option].name}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground">
        {personas[activePersona].description}
      </p>
    </div>
  );
}
