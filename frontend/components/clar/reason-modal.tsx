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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Understanding Your Decision</DialogTitle>
          <DialogDescription>
            Here is why we made this suggestion based on the information you provided.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-4">
          {reasons.map((reason, index) => (
            <div key={index} className="flex items-start gap-3">
              <div className="mt-0.5 flex-shrink-0">
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <p className="text-sm leading-relaxed">{reason}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground text-center">
          These reasons come directly from our decision engine. The final choice is always yours.
        </p>
      </DialogContent>
    </Dialog>
  );
}
