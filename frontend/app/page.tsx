import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Shield,
  Eye,
  Wallet,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
            </div>

            <div className="flex items-center gap-1">
              <span className="text-xl font-semibold tracking-tight">CLA</span>
              <span className="w-7 h-7 rounded-full bg-teal-400 text-white flex items-center justify-center text-sm font-semibold leading-none">
                ₹
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost">Login</Button>
            </Link>
            <Link href="/app">
              <Button>Try Demo</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 py-24 text-center">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            Credible Reasoning Before You Spend
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed mb-8">
            CLAR provides credible, logic-based reasoning before spending
            decisions. No blocking. No nudging. Just accountable clarity before
            you act.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/app">
              <Button size="lg" className="px-8">
                Start Simulation
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="#how-it-works">
              <Button size="lg" variant="outline" className="px-8 bg-transparent">
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Shield,
              title: 'No Bank Access',
              text:
                'We never connect to your bank accounts. Your financial data stays with you.',
            },
            {
              icon: Wallet,
              title: 'No Payments',
              text:
                'We never process or block money. CLAR only provides reasoning.',
            },
            {
              icon: Eye,
              title: 'No Tracking',
              text:
                'No surveillance, no behavioral profiling, no data monetization.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <Card key={title} className="border-0 shadow-md bg-white">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                  <Icon className="h-6 w-6 text-slate-700" />
                </div>
                <h3 className="font-semibold mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto space-y-8">
          {[
            {
              step: 1,
              title: 'Enter Your Intent',
              text:
                'Provide the amount, category, and basic context of the spend.',
            },
            {
              step: 2,
              title: 'Get a Reasoned Output',
              text:
                'Our reasoning engine evaluates your intent using deterministic rules and clear logic.',
            },
            {
              step: 3,
              title: 'Make the Decision',
              text:
                'CLAR informs. You decide. Full control always stays with you.',
            },
          ].map(({ step, title, text }) => (
            <div key={step} className="flex items-start gap-6">
              <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold">
                {step}
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">{title}</h3>
                <p className="text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-6">
          {[
            'Deterministic decisions',
            'Explainable results',
            'Privacy-first design',
            'User-controlled outcomes',
          ].map((text) => (
            <div
              key={text}
              className="flex items-start gap-4 p-6 rounded-xl bg-slate-50"
            >
              <CheckCircle2 className="h-6 w-6 text-emerald-600 mt-0.5" />
              <p className="font-medium">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-slate-50">
        <div className="container mx-auto px-4 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-slate-800 flex items-center justify-center">
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
            </div>
            <span className="font-medium text-sm">CLAR</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Credible logic-based accountable reasoning for financial decisions.
          </p>
        </div>
      </footer>
    </div>
  )
}
  
