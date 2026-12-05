'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, AlertTriangle, PauseCircle, HelpCircle } from 'lucide-react';
import type { Decision, Persona } from '@/lib/api/client';
import { getPersonaConfig } from '@/lib/personas';
import { cn } from '@/lib/utils';

interface DecisionCardProps {
  decision: Decision;
  reasons: string[];
  persona: Persona;
  onShowReasons: () => void;
  onReset: () => void;
}

const decisionStyles: Record<Decision, { bg: string; border: string; icon: string; iconBg: string }> = {
  ALLOW: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    icon: 'text-emerald-600',
    iconBg: 'bg-emerald-100',
  },
  WARN: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    icon: 'text-amber-600',
    iconBg: 'bg-amber-100',
  },
  REFLECT: {
    bg: 'bg-sky-50',
    border: 'border-sky-200',
    icon: 'text-sky-600',
    iconBg: 'bg-sky-100',
  },
};

const DecisionIcon = ({ decision }: { decision: Decision }) => {
  const iconClass = 'h-8 w-8';
  switch (decision) {
    case 'ALLOW':
      return <CheckCircle2 className={iconClass} />;
    case 'WARN':
      return <AlertTriangle className={iconClass} />;
    case 'REFLECT':
      return <PauseCircle className={iconClass} />;
  }
};

export function DecisionCard({ decision, reasons, persona, onShowReasons, onReset }: DecisionCardProps) {
  const personaConfig = getPersonaConfig(persona);
  const styles = decisionStyles[decision];

  return (
    <Card className={cn('border-2 shadow-lg', styles.bg, styles.border)}>
      <CardHeader className="text-center pb-2">
        <div className={cn('mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4', styles.iconBg, styles.icon)}>
          <DecisionIcon decision={decision} />
        </div>
        <CardTitle className="text-2xl font-semibold">
          {personaConfig.decisionLabels[decision]}
        </CardTitle>
        <CardDescription className="text-base mt-2">
          {personaConfig.decisionDescriptions[decision]}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 pt-4">
        {reasons.length > 0 && (
          <Button
            variant="outline"
            onClick={onShowReasons}
            className="w-full bg-transparent"
          >
            <HelpCircle className="mr-2 h-4 w-4" />
            Why this suggestion?
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={onReset}
          className="w-full text-muted-foreground"
        >
          Start Over
        </Button>
        <p className="text-center text-sm text-muted-foreground mt-2">
          {personaConfig.encouragement}
        </p>
      </CardContent>
    </Card>
  );
}
