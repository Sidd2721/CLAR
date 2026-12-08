'use client';

import { useId, useRef, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { Persona } from '@/lib/api/client';
import { personas, usePersona } from '@/contexts/PersonaContext';
import { getMotionTransition, useFxConfig } from '@/lib/motion';

interface PersonaToggleProps {
  value?: Persona;
  onChange?: (persona: Persona) => void;
}

const PERSONA_OPTIONS: Persona[] = ['aspirant', 'senior', 'family'];

export function PersonaToggle({ value, onChange }: PersonaToggleProps) {
  const ctx = usePersona();
  const { fx } = useFxConfig();
  const groupId = useId();
  const labelId = useId();
  const groupRef = useRef<HTMLDivElement | null>(null);
  const [hoveredOption, setHoveredOption] = useState<Persona | null>(null);
  const activePersona = value ?? ctx.persona;
  const handleSelect = onChange ?? ctx.setPersona;

  const activeTransition = getMotionTransition('liquid', fx);
  const hoverTransition = getMotionTransition('snappy', fx);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, option: Persona) => {
    const idx = PERSONA_OPTIONS.indexOf(option);
    if (idx === -1) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIdx = (idx + 1) % PERSONA_OPTIONS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIdx = (idx - 1 + PERSONA_OPTIONS.length) % PERSONA_OPTIONS.length;
    }
    if (nextIdx !== null) {
      handleSelect(PERSONA_OPTIONS[nextIdx]);
      const buttons = groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
      buttons?.[nextIdx]?.focus();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span id={labelId} className="text-sm font-medium text-[var(--ink)]">
          Wording style
        </span>
        <span className="text-xs text-[var(--ink-2)]">
          Rules and verdicts stay identical
        </span>
      </div>

      <LayoutGroup id={groupId}>
        <div
          ref={groupRef}
          role="radiogroup"
          aria-labelledby={labelId}
          onMouseLeave={() => setHoveredOption(null)}
          className="grid grid-cols-3 gap-1.5 rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)] p-1"
        >
          {PERSONA_OPTIONS.map((option) => {
            const selected = activePersona === option;
            const hovered = hoveredOption === option;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => handleSelect(option)}
                onKeyDown={(e) => handleKeyDown(e, option)}
                onMouseEnter={() => setHoveredOption(option)}
                onFocus={() => setHoveredOption(option)}
                onBlur={() => setHoveredOption((prev) => (prev === option ? null : prev))}
                className={cn(
                  'relative min-h-[40px] rounded-[8px] px-3 py-2 text-sm font-medium transition-[color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2',
                  fx !== 'off' && 'hover:-translate-y-[1px] active:scale-[0.97]',
                  selected
                    ? 'text-[var(--ink)] font-semibold'
                    : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                )}
              >
                {hovered && !selected && fx !== 'off' && (
                  <motion.span
                    layoutId={`${groupId}-hover`}
                    transition={hoverTransition}
                    className="absolute inset-0 rounded-[8px] border border-[var(--hairline)] bg-[var(--panel)]/65"
                    aria-hidden="true"
                  />
                )}
                {selected && (
                  <motion.span
                    layoutId={fx === 'off' ? undefined : `${groupId}-pill`}
                    transition={activeTransition}
                    className="absolute inset-0 rounded-[8px] border border-[var(--hairline)] bg-[var(--panel)] shadow-[var(--shadow-sm)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{personas[option].name}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <p className="text-xs text-[var(--ink-2)]">
        {personas[activePersona].description}
      </p>
    </div>
  );
}
