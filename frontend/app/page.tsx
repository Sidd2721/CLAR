import Link from 'next/link';
import { ChevronDown, Shield, Wallet, EyeOff, Clock, Sparkles, Scale, Target, Layers } from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { LiquidButton } from '@/components/clar/liquid-button';
import { LandingPreview } from '@/components/clar/landing-preview';
import { LandingProductShowcase } from '@/components/clar/landing-showcase';
import { Button } from '@/components/ui/button';

const FIVE_RULES = [
  {
    name: 'Daily pace',
    detail: 'Making five or more purchases in one day raises a caution signal.',
    icon: Layers,
  },
  {
    name: 'Small spends adding up',
    detail: 'Annualizes recurring small spends so habitual leaks stay visible.',
    icon: Sparkles,
  },
  {
    name: 'Work effort',
    detail: 'Weighs how many hours of your own earnings this single item costs.',
    icon: Clock,
  },
  {
    name: 'Goal impact',
    detail: 'Measures discretionary budget share and delay to your active savings goal.',
    icon: Target,
  },
  {
    name: 'Reference anchor',
    detail: 'Shows illustrative gold and fixed deposit equivalents with zero verdict weight.',
    icon: Scale,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />

      <main id="main" className="relative z-10 flex-1 pb-24 md:pb-0">
        {/* Night Hero Section */}
        <section className="dark relative isolate overflow-hidden bg-canvas text-ink min-h-[82vh] flex items-center border-b border-line">
          <div className="atmo-layer atmo-night" data-on="true" aria-hidden="true" />
          <div className="grid-floor" aria-hidden="true" />

          <div className="relative z-10 mx-auto max-w-[1120px] w-full px-4 sm:px-6 md:px-8 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-[1.22fr_1fr] gap-8 lg:gap-10 items-center">
            <div className="space-y-5">
              <h1 className="font-display text-[clamp(2.25rem,4.3vw,4rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
                See what a purchase really costs you before you pay.
              </h1>
              <p className="text-base sm:text-lg text-ink-2 leading-relaxed max-w-[48ch]">
                CLAR turns a price into hours of your work and shows how it shifts your goals. No bank access, no payments, no tracking.
              </p>

              <p className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface/85 px-4 py-2 font-display text-base sm:text-lg font-bold text-ink tabular-nums">
                <Clock className="h-4 w-4 text-brand-text shrink-0" aria-hidden="true" />
                ₹2,500 = 10 work hours at ₹250/hour
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <LiquidButton asChild size="lg" className="px-6">
                  <Link href="/check">Check a spend</Link>
                </LiquidButton>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="glass min-h-[44px] px-5 rounded-xl text-ink border-line-strong hover:bg-surface/80"
                >
                  <Link href="/sandbox">Try practice mode</Link>
                </Button>
              </div>

              <div className="space-y-2 pt-1">
                <ul className="flex flex-wrap gap-2 text-sm text-ink-2">
                  {['No bank access', 'No payments', 'No tracking'].map((pill) => (
                    <li key={pill} className="glass rounded-full px-3.5 py-1.5 font-medium">
                      {pill}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-ink-2">
                  <Link
                    href="/data-sources"
                    className="font-medium text-brand-text underline underline-offset-4 hover:opacity-90"
                  >
                    How your data is handled
                  </Link>
                </p>
              </div>
            </div>

            <div className="w-full">
              <LandingPreview />
            </div>
          </div>
        </section>

        {/* Product Showcase */}
        <section className="border-b border-line bg-canvas-2 py-16">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 md:px-8 space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-[32px] md:text-[40px] font-bold leading-tight text-ink">
                Every check shows the full trade-off
              </h2>
              <p className="text-base text-ink-2">
                Sample check for a ₹6,000 shopping spend (static illustration — run your own in Check).
              </p>
            </div>
            <LandingProductShowcase />
          </div>
        </section>

        {/* How a check works (numbered sequence) */}
        <section className="border-b border-line bg-canvas py-16">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 md:px-8 space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-[32px] md:text-[38px] font-bold leading-tight text-ink">
                How a check works
              </h2>
              <p className="text-base text-ink-2">
                Three steps taking about twenty seconds before checkout.
              </p>
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  step: 1,
                  title: 'Enter the amount and category',
                  body: 'Add what you plan to spend (supports shorthand like 6k or 1.5l) and mark if it is essential.',
                },
                {
                  step: 2,
                  title: 'See your time cost and verdict',
                  body: 'Five deterministic rules weigh work hours, daily pace, flexible budget, and your active goal.',
                },
                {
                  step: 3,
                  title: 'Record what you choose',
                  body: 'Buy, wait, or skip without judgment. Your history reflects only what you record.',
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="raised rounded-[20px] p-6 space-y-3"
                >
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white tabular-nums"
                    style={{ background: 'var(--grad)' }}
                  >
                    {item.step}
                  </span>
                  <h3 className="text-lg font-semibold font-display text-ink">
                    {item.title}
                  </h3>
                  <p className="text-sm text-ink-2 leading-relaxed">{item.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Five Rules & Three Outcomes */}
        <section className="border-b border-line bg-canvas-2 py-16">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <h2 className="font-display text-[30px] md:text-[36px] font-bold text-ink">
                  Five clear rules, no guesswork
                </h2>
                <p className="text-base font-medium text-brand-text">
                  Same inputs, same answer, every time.
                </p>
              </div>

              <details className="group raised rounded-[20px] p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-ink min-h-[40px]">
                  <span>See all 5 deterministic rules</span>
                  <ChevronDown
                    className="h-4 w-4 text-ink-2 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4 mt-3 border-t border-line">
                  {FIVE_RULES.map((rule) => {
                    const Icon = rule.icon;
                    return (
                      <div key={rule.name} className="rounded-2xl border border-line bg-canvas-2/60 p-4 space-y-2">
                        <span
                          className="inline-grid h-8 w-8 place-items-center rounded-xl text-white"
                          style={{ background: 'var(--grad)' }}
                          aria-hidden="true"
                        >
                          <Icon size={16} strokeWidth={1.75} />
                        </span>
                        <p className="text-sm font-semibold font-display text-ink">{rule.name}</p>
                        <p className="text-sm text-ink-2 leading-relaxed">{rule.detail}</p>
                      </div>
                    );
                  })}
                </div>
              </details>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <h2 className="font-display text-[30px] md:text-[36px] font-bold text-ink">
                  Three outcomes by sight
                </h2>
                <p className="text-sm text-ink-2">
                  Every verdict pairs an icon, color cue, and plain-language sentence.
                </p>
              </div>

              <div className="raised rounded-[20px] p-6 space-y-5">
                <div className="space-y-2 pb-4 border-b border-line">
                  <VerdictBadge verdict="ALLOW" size="sm" />
                  <p className="text-sm text-ink-2">
                    Fits within your daily pace, work hours, and monthly savings goal.
                  </p>
                </div>

                <div className="space-y-2 pb-4 border-b border-line">
                  <VerdictBadge verdict="WARN" size="sm" />
                  <p className="text-sm text-ink-2">
                    One or two signals fired, such as high work hours or budget stretch.
                  </p>
                </div>

                <div className="space-y-2">
                  <VerdictBadge verdict="REFLECT" size="sm" />
                  <p className="text-sm text-ink-2">
                    Multiple signals fired together, like a large spend that slows your active goal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy Dark Band */}
        <section className="dark relative isolate overflow-hidden bg-canvas text-ink border-b border-line py-16">
          <div className="atmo-layer atmo-split" data-on="true" aria-hidden="true" />
          <div className="relative z-10 mx-auto max-w-[1120px] px-4 sm:px-6 md:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Shield,
                title: 'No bank access',
                body: 'Never asks for bank logins, cards, UPI handles, or account aggregators.',
              },
              {
                icon: Wallet,
                title: 'No payments',
                body: 'Never initiates, holds, or blocks your money. You decide.',
              },
              {
                icon: EyeOff,
                title: 'No tracking',
                body: 'Evaluates only the numbers you enter, with full export and deletion in Settings.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="glass gborder rounded-[20px] p-6 space-y-2">
                  <Icon className="h-5 w-5 text-brand-text" aria-hidden="true" />
                  <h2 className="text-base font-semibold font-display text-ink">{item.title}</h2>
                  <p className="text-sm text-ink-2 leading-relaxed">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative isolate overflow-hidden bg-canvas py-16">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 md:px-8">
            <div className="glass gborder rounded-[28px] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-[28px] sm:text-[34px] font-bold leading-tight text-ink">
                  Take twenty seconds before you buy
                </h2>
                <p className="text-sm text-ink-2">
                  Run a guest check immediately or sign in to track your goals and choices.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Button asChild size="lg" className="btn-primary px-6">
                  <Link href="/check">Check a spend</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="min-h-[44px] rounded-xl bg-surface">
                  <Link href="/login">Sign in</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line bg-surface pb-24 md:pb-6">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 md:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-3">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-ink">CLAR</span>
            <span>v2.0.0</span>
          </div>
          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-4">
            <Link href="/settings" className="hover:text-ink transition-colors">
              Privacy
            </Link>
            <Link href="/data-sources" className="hover:text-ink transition-colors">
              Data sources
            </Link>
            <Link href="/sandbox" className="hover:text-ink transition-colors">
              Practice mode
            </Link>
          </nav>
        </div>
      </footer>

      <BottomBar />
    </div>
  );
}
