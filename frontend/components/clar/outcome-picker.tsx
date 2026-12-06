'use client';

import { Check, Clock, X, HelpCircle } from 'lucide-react';
import type { SpendOutcome } from '@/contexts/SessionContext';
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
  return (
    <div className={cn('space-y-2.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-foreground">What did you decide?</p>
        {value && (
          <span className="text-xs text-muted-foreground">
            Saved to your history (tap any option to update)
          </span>
        )}
      </div>

      <div
        role="group"
        aria-label="Choose what you decided to do"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
      >
        {OUTCOME_OPTIONS.map(({ value: opt, label, icon: Icon }) => {
          const selected = value === opt;
          return (
            <button
              key={opt}
              type="button"
              disabled={disabled || saving}
              aria-pressed={selected}
              onClick={() => onSelect(opt)}
              className={cn(
                'flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-[10px] text-sm font-medium transition-colors',
                selected
                  ? 'border-2 border-[var(--clarity)] bg-[var(--clarity)]/8 text-foreground'
                  : 'border border-input bg-card text-foreground hover:border-foreground/50'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  selected ? 'text-[var(--clarity)]' : 'text-muted-foreground'
                )}
                aria-hidden="true"
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
