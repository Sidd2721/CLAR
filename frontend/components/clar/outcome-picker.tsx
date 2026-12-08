'use client';

import { useId, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { Check, Clock, X, HelpCircle } from 'lucide-react';
import type { SpendOutcome } from '@/contexts/SessionContext';
import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface OutcomePickerProps {
  value: SpendOutcome | null;
  onSelect: (outcome: SpendOutcome) => void | Promise<void>;
  disabled?: boolean;
  saving?: boolean;
  className?: string;
}

const OUTCOME_OPTIONS: Array<{
  value: SpendOutcome;
  label: string;
  icon: typeof Check;
}> = [
  { value: 'Purchased', label: "I'll buy it", icon: Check },
  { value: 'Delayed', label: 'Wait a few days', icon: Clock },
  { value: 'Skip', label: 'Skip it', icon: X },
  { value: 'Undecided', label: 'Not sure yet', icon: HelpCircle },
];

export function OutcomePicker({
  value,
  onSelect,
  disabled = false,
  saving = false,
  className,
}: OutcomePickerProps) {
  const { fx } = useFxConfig();
  const groupId = useId();
  const [hoveredOpt, setHoveredOpt] = useState<SpendOutcome | null>(null);

  const activeTransition = getMotionTransition('liquid', fx);
  const hoverTransition = getMotionTransition('snappy', fx);

  return (
    <div className={cn('space-y-2.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-[var(--ink)]">What did you decide?</p>
        {value && (
          <span className="text-xs text-[var(--ink-2)]">
            Saved to your history (tap any option to update)
          </span>
        )}
      </div>

      <LayoutGroup id={groupId}>
        <div
          role="group"
          aria-label="Choose what you decided to do"
          onMouseLeave={() => setHoveredOpt(null)}
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {OUTCOME_OPTIONS.map(({ value: opt, label, icon: Icon }) => {
            const selected = value === opt;
            const hovered = hoveredOpt === opt;
            return (
              <button
                key={opt}
                type="button"
                disabled={disabled || saving}
                aria-pressed={selected}
                onClick={() => onSelect(opt)}
                onMouseEnter={() => setHoveredOpt(opt)}
                onFocus={() => setHoveredOpt(opt)}
                onBlur={() => setHoveredOpt((prev) => (prev === opt ? null : prev))}
                className={cn(
                  'group relative flex min-h-[44px] items-center justify-center gap-1.5 overflow-hidden rounded-[12px] px-3 py-2 text-sm font-medium transition-[border-color,color,transform,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:opacity-50',
                  fx !== 'off' && 'hover:-translate-y-0.5 active:scale-[0.97]',
                  selected
                    ? 'border-2 border-[var(--brand-btn)] text-[var(--ink)] shadow-[var(--shadow-sm)]'
                    : 'border border-[var(--input-border)] bg-[var(--surface-panel)] text-[var(--ink)] hover:border-[var(--brand-text)]'
                )}
              >
                {hovered && !selected && fx !== 'off' && (
                  <motion.span
                    layoutId={`${groupId}-hover`}
                    transition={hoverTransition}
                    className="absolute inset-0 rounded-[10px] bg-[var(--brand-50)]/60"
                    aria-hidden="true"
                  />
                )}
                {selected && (
                  <motion.span
                    layoutId={fx === 'off' ? undefined : `${groupId}-pill`}
                    transition={activeTransition}
                    className="absolute inset-0 rounded-[10px] bg-[var(--brand-50)]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={cn(
                    'relative z-10 h-4 w-4 shrink-0 transition-transform duration-150',
                    fx !== 'off' && 'group-hover:scale-110',
                    selected ? 'text-[var(--brand-text)]' : 'text-[var(--ink-2)] group-hover:text-[var(--ink)]'
                  )}
                  aria-hidden="true"
                />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}
