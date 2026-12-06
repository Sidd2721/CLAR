'use client';

import { useState } from 'react';
import { LandingPreview } from './landing-preview';
import { HeroScene } from './hero-scene';
import { DecisionCard } from './decision-card';
import { useTilt } from '@/hooks/use-tilt';
import type { SimulateResponse } from '@/lib/api/client';

const SAMPLE_RESULT: SimulateResponse = {
  decision_id: null,
  verdict: 'WARN',
  score: 1.0,
  sentence: 'Think twice: ₹6,000.00 carries a noticeable trade-off.',
  reasons: [
    'Costs 30.0 hours of your work.',
    'Takes 1.2x your discretionary budget.',
    'Delays Laptop from 8.0 to 9.2 months (+1.2 months).',
    'Reference only (never changes verdict): equals 0.600 g gold or ₹7,280.45 in a 3y FD at 6.5% p.a.',
  ],
  awareness: {
    amount: 6000,
    hours: 30.0,
    days_of_work: 3.8,
    income_share: 0.19,
  },
  alignment: {
    budget_share: 1.2,
    goal_title: 'Laptop',
    goal_months_now: 8.0,
    goal_months_with_purchase: 9.2,
    goal_delay_months: 1.2,
  },
  alternatives: {
    gold: {
      grams: 0.6,
      inr_per_gram: 10000,
      freshness: 'illustrative',
      source: 'illustrative (default ₹10,000/g)',
    },
    fd: {
      '1y': { rate: 0.065, maturity: 6399.61 },
      '3y': { rate: 0.065, maturity: 7280.45 },
      '5y': { rate: 0.065, maturity: 8282.52 },
      freshness: 'illustrative',
      source: 'illustrative (6.5% p.a. quarterly)',
    },
  },
};

export function HeroRightColumn() {
  const [hours, setHours] = useState(16);
  return (
    <div className="space-y-5">
      <HeroScene hours={hours} />
      <LandingPreview onHoursChange={setHours} />
    </div>
  );
}

export function LandingProductShowcase() {
  const tiltRef = useTilt<HTMLDivElement>(4);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div ref={tiltRef} className="lg:col-span-8 tilt">
        <DecisionCard
          result={SAMPLE_RESULT}
          category="shopping"
          hourlyIncome={200}
          hideOutcomePicker
          interactiveTilt={false}
          syncAtmosphere={false}
          onReset={() => {
            if (typeof window !== 'undefined') {
              window.location.href = '/check?amount=6000';
            }
          }}
        />
      </div>

      <div className="lg:col-span-4 space-y-4">
        {[
          {
            title: 'The cost in hours',
            body: 'Translates rupees into working slabs so ₹6,000 reads immediately as 30.0 hours of your work.',
          },
          {
            title: 'What it does to your goal',
            body: 'Shows your active savings timeline before and after the purchase without guessing.',
          },
          {
            title: 'Why we said this',
            body: 'Every rule that fired is listed in plain language, and reference gold and FD rates carry zero verdict weight.',
          },
        ].map((callout) => (
          <div key={callout.title} className="glass gborder rounded-[20px] p-5 space-y-1.5">
            <h3 className="font-display text-base font-semibold text-ink">{callout.title}</h3>
            <p className="text-sm text-ink-2 leading-relaxed">{callout.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
