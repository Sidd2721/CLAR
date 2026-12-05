'use client';

import { cn } from '@/lib/utils';
import type { Persona } from '@/lib/api/client';
import { personas } from '@/lib/personas';

interface PersonaToggleProps {
  value: Persona;
  onChange: (persona: Persona) => void;
}

export function PersonaToggle({ value, onChange }: PersonaToggleProps) {
  const personaOptions: Persona[] = ['senior', 'aspirant'];

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-muted-foreground">Communication Style</span>
      <div className="flex gap-2 p-1 bg-muted rounded-lg">
        {personaOptions.map((persona) => (
          <button
            key={persona}
            type="button"
            onClick={() => onChange(persona)}
            className={cn(
              'flex-1 px-4 py-2 text-sm font-medium rounded-md transition-all',
              value === persona
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {personas[persona].name}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {personas[value].description}
      </p>
    </div>
  );
}
