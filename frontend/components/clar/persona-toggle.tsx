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
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span id="persona-group-label" className="text-sm font-medium text-foreground">
          Wording style
        </span>
        <span className="text-xs text-muted-foreground">
          Rules and verdicts stay identical
        </span>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="persona-group-label"
        className="grid grid-cols-3 gap-1.5 p-1 bg-muted rounded-[12px] border border-border"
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
                'min-h-[40px] px-3 py-2 text-sm font-medium rounded-[8px] transition-colors',
                selected
                  ? 'bg-card text-foreground border border-border'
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
