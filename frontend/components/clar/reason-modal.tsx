'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CheckCircle2 } from 'lucide-react';

interface ReasonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reasons: string[];
}

export function ReasonModal({ open, onOpenChange, reasons }: ReasonModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md raised rounded-[20px] border border-[var(--hairline)]">
        <DialogHeader>
          <DialogTitle className="font-display text-ink">
            Why this suggestion appeared
          </DialogTitle>
          <DialogDescription className="text-ink-2">
            Deterministic rules evaluated against the numbers on your profile.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-3">
          {reasons.map((reason, index) => (
            <div key={index} className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                <CheckCircle2 className="h-4 w-4 text-brand-text" aria-hidden="true" />
              </div>
              <p className="text-sm leading-relaxed text-ink">{reason}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-ink-3 text-center">
          These reasons come directly from our deterministic rule engine. The final choice is yours.
        </p>
      </DialogContent>
    </Dialog>
  );
}
