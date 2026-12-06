'use client';

import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { Persona } from '@/lib/api/client';
import { personas, usePersona } from '@/contexts/PersonaContext';
import { spring } from '@/lib/motion';

interface PersonaToggleProps {
  value?: Persona;
  onChange?: (persona: Persona) => void;
}

const PERSONA_OPTIONS: Persona[] = ['aspirant', 'senior', 'family'];

export function PersonaToggle({ value, onChange }: PersonaToggleProps) {
  const ctx = usePersona();
  const prefersReducedMotion = useReducedMotion();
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

      <LayoutGroup id="clar-wording-tabs">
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
                  'relative min-h-[40px] px-3 py-2 text-sm font-medium rounded-[8px] transition-colors',
                  selected
                    ? 'text-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {selected && (
                  <motion.span
                    layoutId={prefersReducedMotion ? undefined : 'clar-wording-pill'}
                    transition={spring.liquid}
                    className="absolute inset-0 rounded-[8px] bg-card border border-border shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{personas[option].name}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <p className="text-xs text-muted-foreground">
        {personas[activePersona].description}
      </p>
    </div>
  );
}
