'use client';

import { AlertTriangle, CheckCircle2, PauseCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { spring } from '@/lib/motion';
import type { Decision } from '@/lib/api/client';

const ICON = {
  ALLOW: CheckCircle2,
  WARN: AlertTriangle,
  REFLECT: PauseCircle,
} as const;

const LABEL: Record<Decision, string> = {
  ALLOW: 'Looks fine',
  WARN: 'Think twice',
  REFLECT: 'Pause and reconsider',
};

export function VerdictOrb({ verdict }: { verdict: Decision }) {
  const Icon = ICON[verdict];
  return (
    <motion.div
      className="orb shrink-0"
      data-verdict={verdict.toLowerCase()}
      role="img"
      aria-label={LABEL[verdict]}
      initial={{ scale: 0.88, opacity: 1 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={spring.bouncy}
    >
      <Icon size={40} strokeWidth={2} aria-hidden="true" />
    </motion.div>
  );
}

export function IsometricSlabs({ hours }: { hours: number }) {
  const totalSlabs = 4;
  const filledCount = Math.min(totalSlabs, Math.max(0, Math.ceil(hours / 8)));

  return (
    <div
      className="hidden sm:flex items-center justify-center w-28 h-24 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <div className="iso flex flex-col-reverse gap-1">
        {Array.from({ length: totalSlabs }, (_, i) => {
          const active = i < filledCount;
          return (
            <div key={i} className={`slab3d ${active ? '' : 'empty'}`}>
              <div className="top" />
              <div className="front" />
              <div className="side" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
