import Link from 'next/link';
import { Shield, Wallet, EyeOff } from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { LandingPreview } from '@/components/clar/landing-preview';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { Button } from '@/components/ui/button';

const FIVE_RULES = [
  {
    name: 'Daily pace',
    detail: 'Making five or more purchases in one day raises a caution signal.',
  },
  {
    name: 'Small spends adding up',
    detail: 'Reaching Rs 3,000 or more in small frequent buys this month adds weight.',
  },
  {
    name: 'Work effort',
    detail: 'Spending eight or more hours of your work on a single item triggers a pause check.',
  },
  {
    name: 'Goal impact',
    detail: 'When a savings goal is active, spending 20% or more of monthly income weighs heavily.',
  },
  {
    name: 'Large-amount pause',
    detail: 'Any single purchase of Rs 5,000 or more prompts an extra check before you pay.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar />

      <main className="flex-1 pb-20 md:pb-12">
        {/* Hero */}
        <section className="border-b border-border bg-background">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[56px] font-bold leading-[1.08] tracking-tight text-foreground">
                See what a purchase really costs you before you pay.
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-[54ch]">
                CLAR gives you a calm pause before checkout: work hours spent, goal delay,
                and plain reasons using the same five rules every time.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  asChild
                  size="lg"
                  className="min-h-[44px] px-6 rounded-[10px] bg-primary text-primary-foreground"
                >
                  <Link href="/check">Check a spend</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="min-h-[44px] px-5 rounded-[10px] bg-card"
                >
                  <Link href="/login">Sign in</Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <LandingPreview />
            </div>
          </div>
        </section>

        {/* Three guarantees as one calm row */}
        <section aria-label="Privacy guarantees" className="border-b border-border bg-card">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:divide-x md:divide-border">
              <div className="flex items-start gap-3 md:pr-6">
                <Shield className="h-5 w-5 text-[var(--clarity)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-semibold text-foreground">No bank access</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Never asks for bank logins, cards, or account links.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 md:px-6">
                <Wallet className="h-5 w-5 text-[var(--clarity)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-semibold text-foreground">No payments</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Never holds, moves, or blocks your money. You decide.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 md:pl-6">
                <EyeOff className="h-5 w-5 text-[var(--clarity)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-semibold text-foreground">No tracking</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Only evaluates the numbers you type in during your check.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How a check works — real numbered sequence */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 py-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-tight text-foreground">
              How a check works
            </h2>
            <p className="text-base text-muted-foreground">
              Three steps, taking about twenty seconds before you pay.
            </p>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: 1,
                title: 'Enter the amount and category',
                body: 'Add what you plan to spend and whether it is an essential expense.',
              },
              {
                step: 2,
                title: 'See your time cost and verdict',
                body: 'Five deterministic rules weigh work hours, daily pace, and your active goal.',
              },
              {
                step: 3,
                title: 'Record what you choose',
                body: 'Decide whether to buy, wait, or skip. Your history reflects only your choice.',
              },
            ].map((item) => (
              <li
                key={item.step}
                className="rounded-[16px] border border-border bg-card p-6 space-y-3"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-secondary text-sm font-semibold text-foreground tabular-nums">
                  {item.step}
                </span>
                <h3 className="text-lg font-semibold font-display text-foreground">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Five rules + Static sample result */}
        <section className="border-t border-border bg-card">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <h2 className="font-display text-[28px] font-semibold text-foreground">
                  Five clear rules, no guesswork
                </h2>
                <p className="text-base font-medium text-[var(--clarity)]">
                  Same answer every time for the same inputs.
                </p>
              </div>

              <ul className="divide-y divide-border rounded-[16px] border border-border bg-background/60">
                {FIVE_RULES.map((rule) => (
                  <li key={rule.name} className="px-5 py-4 space-y-1">
                    <p className="text-sm font-semibold text-foreground">{rule.name}</p>
                    <p className="text-sm text-muted-foreground">{rule.detail}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <h2 className="font-display text-[28px] font-semibold text-foreground">
                  Three outcomes by sight
                </h2>
                <p className="text-sm text-muted-foreground">
                  Every verdict pairs a clear icon, tint, and plain words.
                </p>
              </div>

              <div className="rounded-[16px] border border-border bg-background/60 p-5 space-y-4">
                <div className="space-y-2 pb-4 border-b border-border">
                  <VerdictBadge verdict="ALLOW" size="sm" />
                  <p className="text-sm text-muted-foreground">
                    Fits within your daily pace, work hours, and monthly savings goal.
                  </p>
                </div>

                <div className="space-y-2 pb-4 border-b border-border">
                  <VerdictBadge verdict="WARN" size="sm" />
                  <p className="text-sm text-muted-foreground">
                    One or two signals fired, such as repeated daily buys or high work hours.
                  </p>
                </div>

                <div className="space-y-2">
                  <VerdictBadge verdict="REFLECT" size="sm" />
                  <p className="text-sm text-muted-foreground">
                    Multiple signals fired, like a Rs 6,000 shopping spend that slows your goal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-background pb-20 md:pb-6">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">CLAR</span>
          <p className="text-center">
            No bank access. No payments. No tracking. Accountable clarity before you spend.
          </p>
        </div>
      </footer>

      <BottomBar />
    </div>
  );
}
