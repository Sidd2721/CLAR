'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Cpu, Database, EyeOff, Shield, Wallet } from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { LiquidButton } from '@/components/clar/liquid-button';
import { LandingPreview } from '@/components/clar/landing-preview';
import { LandingProductShowcase } from '@/components/clar/landing-showcase';
import { HeroScene } from '@/components/clar/hero-scene';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useClarTheme } from '@/components/providers';

const BENCHMARK_HONESTY = [
  {
    name: '24K gold reference',
    source: 'Gold-API spot reference (illustrative fallback ₹10,000/g)',
    freshness: 'Checked per request or cached hourly; zero verdict weight',
  },
  {
    name: 'Fixed deposit compounding',
    source: '6.5% p.a. quarterly compounding reference',
    freshness: 'Illustrative benchmark; no tax or early-exit deductions',
  },
  {
    name: 'Work-hour converter',
    source: '8-hour working day convention against your hourly rate',
    freshness: 'Calculated deterministically on every check',
  },
  {
    name: 'INR and USD reference',
    source: 'Frankfurter / ECB daily reference rate',
    freshness: 'Updated daily on /data-sources',
  },
];

const PRIVACY_PROMISES = [
  {
    icon: Shield,
    title: 'No bank access',
    body: 'Never asks for bank logins, debit or credit cards, UPI handles, or account aggregators.',
  },
  {
    icon: Wallet,
    title: 'No payments',
    body: 'Never initiates, holds, or blocks your money. Every decision stays yours.',
  },
  {
    icon: EyeOff,
    title: 'No automatic tracking',
    body: 'Evaluates only the numbers you enter, with full JSON/CSV export and deletion in Settings.',
  },
  {
    icon: Cpu,
    title: 'No generative AI in decisions',
    body: 'Five deterministic rules produce the exact same verdict and reasons for identical inputs.',
  },
];

export default function LandingPage() {
  const { theme, resolvedMode } = useClarTheme();
  const [heroAmount, setHeroAmount] = useState<number | null>(6000);
  const [hourlyRate, setHourlyRate] = useState<number>(200);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />

      <div className="flex-1 flex flex-col lg:pl-[68px]">
        <main id="main" className="relative z-10 flex-1 pb-24 md:pb-8">
          {/* Hero: Night Atmosphere, Live Quick Check + WebGL HeroScene */}
          <section className="border-b border-[var(--hairline)]">
            <div className="mx-auto max-w-[1200px] w-full px-4 sm:px-6 lg:px-8 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              <div className="lg:col-span-6 space-y-5">
                <h1 className="font-display text-[32px] sm:text-[42px] lg:text-[44px] font-bold leading-[1.08] tracking-[-0.03em] text-ink">
                  See what a purchase really costs you before you pay.
                </h1>
                <p className="text-base text-ink-2 leading-relaxed max-w-[52ch]">
                  Check any planned spend against your work hours, budget, and savings goal. Zero sign-up required.
                </p>

                <LandingPreview
                  amount={heroAmount}
                  onAmountChange={setHeroAmount}
                  hourlyRate={hourlyRate}
                />
              </div>

              <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3">
                <HeroScene theme={theme} mode={resolvedMode} />
                <p className="text-xs text-ink-3 text-center">
                  Example: 24K gold reference coin over a liquid surface (illustrative only).
                </p>
              </div>
            </div>
          </section>

          {/* AAA Framework as Three Physical Interactive Demos */}
          <section
            aria-labelledby="aaa-heading"
            className="border-b border-[var(--hairline)] py-12 md:py-16"
          >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-7">
              <div className="max-w-2xl space-y-2">
                <h2
                  id="aaa-heading"
                  className="font-display text-[28px] md:text-[34px] font-bold leading-tight text-ink"
                >
                  Three lenses on every spend
                </h2>
                <p className="text-base text-ink-2">
                  Adjust the amount above or hourly rate below to inspect the example figures live.
                </p>
              </div>

              <LandingProductShowcase
                amount={heroAmount}
                hourlyRate={hourlyRate}
                onHourlyRateChange={setHourlyRate}
              />
            </div>
          </section>

          {/* Deterministic Rules & Three Outcomes */}
          <section
            aria-labelledby="outcomes-heading"
            className="border-b border-[var(--hairline)] py-12 md:py-16"
          >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="space-y-1.5">
                  <h2
                    id="outcomes-heading"
                    className="font-display text-[28px] md:text-[32px] font-bold text-ink"
                  >
                    Three outcomes by sight
                  </h2>
                  <p className="text-sm text-ink-2">
                    Every verdict pairs an icon, distinct wording, and plain-language reasons. Essential expenses (rent, groceries, utilities, health, education) stay calm and supportive.
                  </p>
                </div>

                <Card tier="raised" className="rounded-[20px] p-5 sm:p-6 space-y-4">
                  <div className="space-y-1.5 pb-3.5 border-b border-[var(--hairline)]">
                    <VerdictBadge verdict="ALLOW" size="sm" />
                    <p className="text-sm text-ink-2">
                      Fits within your daily pace, work hours, and monthly savings goal.
                    </p>
                  </div>

                  <div className="space-y-1.5 pb-3.5 border-b border-[var(--hairline)]">
                    <VerdictBadge verdict="WARN" size="sm" />
                    <p className="text-sm text-ink-2">
                      One or two signals fired, such as high work hours or budget stretch.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <VerdictBadge verdict="REFLECT" size="sm" />
                    <p className="text-sm text-ink-2">
                      Multiple signals fired together, like a large non-essential spend that delays your active goal.
                    </p>
                  </div>
                </Card>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="space-y-1.5">
                  <h2 className="font-display text-[28px] md:text-[32px] font-bold text-ink">
                    Five rules, same answer every time
                  </h2>
                  <p className="text-sm text-ink-2">
                    Identical inputs always produce the identical verdict and reasons.
                  </p>
                </div>

                <details open className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] px-5 py-3.5 text-sm font-semibold text-ink">
                    <span>How the five rules evaluate a spend</span>
                    <ChevronDown
                      className="h-4 w-4 text-ink-2 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <Card tier="panel" className="mt-2 rounded-[20px] p-5 space-y-3 text-sm text-ink-2">
                    <p>
                      <strong className="text-ink">Daily pace:</strong> flags five or more non-essential spends in one day.
                    </p>
                    <p>
                      <strong className="text-ink">Small spends adding up:</strong> annualizes recurring small spends over twelve months.
                    </p>
                    <p>
                      <strong className="text-ink">Work effort:</strong> weighs hours of your own earnings needed for the item.
                    </p>
                    <p>
                      <strong className="text-ink">Goal impact:</strong> measures flexible budget share and active goal timeline delay.
                    </p>
                    <p>
                      <strong className="text-ink">Essential safeguard:</strong> caps essential categories at Think twice so necessities are never flagged harshly.
                    </p>
                  </Card>
                </details>
              </div>
            </div>
          </section>

          {/* Privacy Promises */}
          <section
            aria-labelledby="privacy-heading"
            className="border-b border-[var(--hairline)] py-12 md:py-16"
          >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-7">
              <div className="max-w-2xl space-y-2">
                <h2
                  id="privacy-heading"
                  className="font-display text-[28px] md:text-[32px] font-bold text-ink"
                >
                  What CLAR never does
                </h2>
                <p className="text-sm text-ink-2">
                  Built to stay private and predictable without connecting to your accounts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {PRIVACY_PROMISES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Card key={item.title} tier="panel" className="rounded-[20px] p-5 space-y-2.5">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--brand-50)] text-[var(--brand-text)]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="font-display text-base font-semibold text-ink">
                        {item.title}
                      </h3>
                      <p className="text-sm text-ink-2 leading-relaxed">{item.body}</p>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Benchmark Honesty */}
          <section
            aria-labelledby="benchmarks-heading"
            className="border-b border-[var(--hairline)] py-12 md:py-16"
          >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <h2
                    id="benchmarks-heading"
                    className="font-display text-[28px] md:text-[32px] font-bold text-ink"
                  >
                    Benchmark sources and freshness
                  </h2>
                  <p className="text-sm text-ink-2">
                    Reference comparisons are labelled clearly and never alter a verdict.
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="min-h-[40px] rounded-[12px] shrink-0">
                  <Link href="/data-sources">
                    <Database className="h-4 w-4 text-[var(--brand-text)]" aria-hidden="true" />
                    Inspect live sources
                  </Link>
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {BENCHMARK_HONESTY.map((item) => (
                  <Card key={item.name} tier="panel" className="rounded-[16px] p-4 space-y-1.5">
                    <p className="font-display text-sm font-semibold text-ink">{item.name}</p>
                    <p className="text-xs text-ink-2">{item.source}</p>
                    <p className="text-xs text-ink-3">{item.freshness}</p>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* Calm Bottom CTA */}
          <section className="py-12 md:py-16">
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
              <Card tier="glass" glassTier="a" className="rounded-[28px] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-1.5 max-w-xl">
                  <h2 className="font-display text-[24px] sm:text-[28px] font-bold text-ink">
                    Run a check with your own numbers
                  </h2>
                  <p className="text-sm text-ink-2">
                    Check as a guest in seconds, or sign in to save checks, goals, and monthly insights.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <LiquidButton asChild size="lg">
                    <Link href="/check">Open full check</Link>
                  </LiquidButton>
                  <Button asChild variant="outline" size="lg" className="min-h-[44px] rounded-[12px]">
                    <Link href="/login">Sign in</Link>
                  </Button>
                </div>
              </Card>
            </div>
          </section>
        </main>

        <footer className="relative z-10 border-t border-[var(--hairline)] bg-[var(--panel)]/60 pb-24 md:pb-6">
          <div className="mx-auto max-w-[1200px] w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-3">
            <div className="flex items-center gap-3">
              <span className="font-display font-bold text-ink">CLAR</span>
              <span>Think before you spend</span>
            </div>
            <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-4">
              <Link href="/check" className="hover:text-ink transition-colors">
                Check a spend
              </Link>
              <Link href="/sandbox" className="hover:text-ink transition-colors">
                Practice mode
              </Link>
              <Link href="/data-sources" className="hover:text-ink transition-colors">
                Data sources
              </Link>
              <Link href="/settings" className="hover:text-ink transition-colors">
                Settings and privacy
              </Link>
              <Link href="/login" className="hover:text-ink transition-colors">
                Sign in
              </Link>
            </nav>
          </div>
        </footer>
      </div>

      <BottomBar />
    </div>
  );
}
