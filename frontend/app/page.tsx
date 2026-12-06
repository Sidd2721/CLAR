import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Navbar } from '@/components/clar/navbar';
import {
  Shield,
  Eye,
  Wallet,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="clar-grid-bg border-b border-border/60">
          <div className="container mx-auto px-4 py-16 md:py-24 text-center clar-fade-up">
            <div className="max-w-3xl mx-auto">
            <Badge
              variant="secondary"
              className="mb-4 px-3 py-1 text-xs font-medium border border-border"
            >
              Deterministic Pre-Spend Decision Clarity
            </Badge>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Think Clearly Before You Spend
            </h1>
            <p className="text-base sm:text-xl text-muted-foreground leading-relaxed mb-8">
              Type an amount and category before you buy. CLAR gives you{' '}
              <span className="font-semibold text-[var(--verdict-allow)]">ALLOW</span>,{' '}
              <span className="font-semibold text-[var(--verdict-warn)]">WARN</span>, or{' '}
              <span className="font-semibold text-[var(--verdict-reflect)]">REFLECT</span>{' '}
              with plain-language reasons, work-hour cost, and goal alignment.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/app">
                <Button size="lg" className="w-full sm:w-auto px-8 shadow-sm transition-transform hover:-translate-y-0.5">
                  Check a Spend
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/sandbox">
                <Button size="lg" variant="outline" className="w-full sm:w-auto px-8 transition-transform hover:-translate-y-0.5">
                  Try Sandbox
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="ghost" className="w-full sm:w-auto px-6">
                  Quick Sign-In
                </Button>
              </Link>
            </div>
          </div>
          </div>
        </section>

        {/* Privacy Guarantees */}
        <section aria-label="Privacy guarantees" className="container mx-auto px-4 py-12">
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Shield,
                title: 'No Bank Access',
                text: 'CLAR never connects to bank accounts or financial institutions.',
              },
              {
                icon: Wallet,
                title: 'No Payments',
                text: 'CLAR never moves, holds, or blocks money. You stay in full control.',
              },
              {
                icon: Eye,
                title: 'No Tracking',
                text: 'No background transaction tracking, no behavioral ads, no data selling.',
              },
            ].map(({ icon: Icon, title, text }) => (
              <Card key={title} className="border border-border shadow-sm bg-card clar-card-hover">
                <CardContent className="pt-6">
                  <div className="w-11 h-11 rounded-lg bg-accent/15 flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
                  </div>
                  <h2 className="font-semibold text-base mb-1.5">{title}</h2>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="container mx-auto px-4 py-12">
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: 1,
                title: 'Enter Your Intent',
                text: 'Provide the amount, category, and basic income context.',
              },
              {
                step: 2,
                title: 'Get Deterministic Reasoning',
                text: 'Five transparent rules evaluate your intent—same input always gives the same answer.',
              },
              {
                step: 3,
                title: 'Choose Your Outcome',
                text: 'See work-hour cost, goal impact, and alternatives, then record your own choice.',
              },
            ].map(({ step, title, text }) => (
              <div key={step} className="flex items-start gap-4 p-5 rounded-xl border border-border bg-card clar-card-hover">
                <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold shrink-0">
                  {step}
                </div>
                <div>
                  <h3 className="font-semibold text-base mb-1">{title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Core Principles */}
        <section className="container mx-auto px-4 py-12">
          <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              'Deterministic decisions — zero randomness',
              'Explainable reasons in plain English',
              'Privacy-first — no bank credentials ever',
              'User-controlled outcomes & local goal alignment',
            ].map((text) => (
              <div
                key={text}
                className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card"
              >
                <CheckCircle2 className="h-5 w-5 text-[var(--verdict-allow)] shrink-0" aria-hidden="true" />
                <p className="text-sm font-medium">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card mt-12">
        <div className="container mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-primary flex items-center justify-center">
              <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
            </div>
            <span className="font-semibold text-sm">CLAR</span>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            No bank access. No payments. No tracking. Accountable clarity before you spend.
          </p>
        </div>
      </footer>
    </div>
  );
}
