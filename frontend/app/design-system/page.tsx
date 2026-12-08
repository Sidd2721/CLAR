'use client';

import { useState, type MouseEvent } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  FlaskConical,
  History,
  Info,
  LayoutGrid,
  Moon,
  Monitor,
  MousePointer2,
  PauseCircle,
  PlusCircle,
  Sparkles,
  Sun,
  Target,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageShell } from '@/components/page-shell';
import { AmountInput } from '@/components/clar/amount-input';
import { Banner } from '@/components/clar/banner';
import { CoinTower } from '@/components/clar/coin-tower';
import { EmptyState } from '@/components/clar/empty-state';
import { ErrorState } from '@/components/clar/error-state';
import { FdCurve } from '@/components/clar/fd-curve';
import { GoldCoin } from '@/components/clar/gold-coin';
import { LiquidButton } from '@/components/clar/liquid-button';
import { GooShapeAccent } from '@/components/clar/liquid-goo';
import { Loader } from '@/components/clar/loader';
import { MonthStepper } from '@/components/clar/month-stepper';
import { ProgressBar } from '@/components/clar/progress-bar';
import { Skeleton } from '@/components/clar/skeleton';
import { StatTile } from '@/components/clar/stat-tile';
import { ThemeDial, ThemeDialControls } from '@/components/clar/theme-dial';
import { TimeRibbon } from '@/components/clar/time-ribbon';
import { VerdictBadge } from '@/components/clar/verdict-badge';
import { IsometricSlabs, VerdictOrb } from '@/components/clar/verdict-orb';
import { Vessel } from '@/components/clar/vessel';
import { ExpenseVsSavingChart } from '@/components/charts/ExpenseVsSavingChart';
import SimpleBarGraph from '@/components/SimpleBarGraph';
import { useClarTheme } from '@/components/providers';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatINR } from '@/lib/format';
import {
  DURATIONS_MS,
  EASE_EXPRESSIVE,
  EASE_STANDARD,
  spring,
  useFxConfig,
} from '@/lib/motion';
import {
  THEMES,
  getThemeMeta,
  type ClarFxPreference,
  type ClarMode,
} from '@/lib/theme-config';
import { cn } from '@/lib/utils';

const RADIUS_SCALE = [
  { token: '--radius-xs', px: '6px', usage: 'Inputs, chips, segments' },
  { token: '--radius-sm', px: '12px', usage: 'Panels, buttons, controls' },
  { token: '--radius-md', px: '20px', usage: 'Raised & featured cards' },
  { token: '--radius-lg', px: '28px', usage: 'Hero surfaces' },
  { token: '--radius-full', px: '9999px', usage: 'Pills, orbs, liquid sliders' },
] as const;

const TYPE_SCALE = [
  { name: 'display', spec: '56 / 60', className: 'type-display', sample: '₹2,500 = 10h' },
  { name: 'h1', spec: '40 / 44', className: 'type-h1', sample: 'Pause before you pay' },
  { name: 'h2', spec: '30 / 36', className: 'type-h2', sample: 'Awareness, alignment, alternatives' },
  { name: 'h3', spec: '22 / 28', className: 'type-h3', sample: 'Goal delay impact' },
  {
    name: 'body-lg',
    spec: '18 / 28',
    className: 'type-body-lg',
    sample: 'Readable long-form lead text under 75 characters per line.',
  },
  {
    name: 'body',
    spec: '16 / 24',
    className: 'type-body',
    sample: 'Deterministic pre-spend check with zero bank access.',
  },
  { name: 'small', spec: '14 / 20', className: 'type-small', sample: '3.3% of flexible budget • Updated today' },
  { name: 'micro', spec: '12 / 16', className: 'type-micro', sample: 'Tabular figures: ₹1,50,000.00' },
] as const;

const ATMOSPHERES = [
  { key: 'night', route: '/', desc: 'Landing aurora' },
  { key: 'split', route: '/login', desc: 'Split identity' },
  { key: 'focus', route: '/check', desc: 'Quiet input focus' },
  { key: 'dual', route: '/check (result)', desc: 'Dual glow' },
  { key: 'horizon', route: '/overview', desc: 'Horizon grid' },
  { key: 'quiet', route: '/goals, /history', desc: 'Calm depth' },
  { key: 'chart', route: '/insights', desc: 'Chart focus' },
  { key: 'blueprint', route: '/sandbox', desc: 'Practice grid' },
  { key: 'calm', route: '/settings, /data-sources', desc: 'Restrained wash' },
] as const;

const FX_OPTIONS: Array<{ id: ClarFxPreference; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'full', label: 'Full' },
  { id: 'lite', label: 'Lite' },
  { id: 'off', label: 'Off' },
];

const MODE_OPTIONS: Array<{ id: ClarMode; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

const SAMPLE_BAR_DATA: Record<string, number> = {
  Shopping: 6000,
  Food: 3400,
  Transport: 1850,
  Utilities: 2200,
  Entertainment: 1400,
};

function getClickOrigin(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  return {
    x: e.clientX || rect.left + rect.width / 2,
    y: e.clientY || rect.top + rect.height / 2,
  };
}

export default function DesignSystemPage() {
  const {
    theme,
    mode,
    resolvedMode,
    fxPreference,
    fx,
    downgradedForSession,
    cursorEnabled,
    setThemeName,
    setMode,
    setFxPreference,
    setCursorEnabled,
  } = useClarTheme();
  const fxConfig = useFxConfig();
  const activeMeta = getThemeMeta(theme);

  const [amountVal, setAmountVal] = useState<number | null>(6000);
  const [selectVal, setSelectVal] = useState('shopping');
  const [segmentVal, setSegmentVal] = useState<'essentials' | 'flexible' | 'all'>('all');
  const [filterChips, setFilterChips] = useState<string[]>(['paused']);
  const [toggleOn, setToggleOn] = useState(true);
  const [checkA, setCheckA] = useState(true);
  const [checkB, setCheckB] = useState(false);
  const [radioVal, setRadioVal] = useState('aspirant');
  const [vesselLevel, setVesselLevel] = useState(68);
  const [sliderVal, setSliderVal] = useState(62);
  const [stepYear, setStepYear] = useState(2026);
  const [stepMonth, setStepMonth] = useState(12);
  const [btnLoading, setBtnLoading] = useState(false);
  const [btnSuccess, setBtnSuccess] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const toggleFilterChip = (id: string) => {
    setFilterChips((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <PageShell
      title="Liquid Midnight design system"
      subtitle="Gate 2 foundations & Gate 3 Section 8.8 component x state matrix across 5 themes x 2 modes (10 combinations)."
      action={<ThemeDial />}
    >
      {/* 1. Live Theme Dial, Effects Control, Cursor & Atmosphere Status */}
      <section className="raised rounded-[20px] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="type-h3 text-ink">Theme dial, effects tier & cursor status</h2>
            <p className="type-small text-ink-2">
              Active: <strong className="text-ink">{activeMeta.label}</strong> ({resolvedMode}) •
              FX: <strong className="text-ink">{fx}</strong>
              {fxPreference === 'auto' ? ' (auto)' : ''}
              {downgradedForSession ? ' • downgraded for frame budget' : ''} • Cursor:{' '}
              <strong className="text-ink">{cursorEnabled && fx === 'full' ? 'active' : 'off'}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Color mode"
              className="inline-flex rounded-full border border-[var(--input-border)] bg-[var(--sunken)] p-1 gap-1"
            >
              {MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={(e) => setMode(opt.id, getClickOrigin(e))}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium min-h-[36px] transition-colors',
                      selected
                        ? 'bg-[var(--brand-btn)] text-[var(--btn-text)]'
                        : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Effects tier"
              className="inline-flex rounded-full border border-[var(--input-border)] bg-[var(--sunken)] p-1 gap-1"
            >
              {FX_OPTIONS.map((opt) => {
                const selected = fxPreference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFxPreference(opt.id)}
                    className={cn(
                      'rounded-full px-3 py-1.5 text-xs font-medium min-h-[36px] transition-colors',
                      selected
                        ? 'bg-[var(--brand-btn)] text-[var(--btn-text)]'
                        : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-pressed={cursorEnabled}
              onClick={() => setCursorEnabled(!cursorEnabled)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium min-h-[44px]',
                cursorEnabled
                  ? 'border-[var(--brand-btn)] bg-[var(--brand-50)] text-[var(--brand-text)]'
                  : 'border-[var(--input-border)] bg-[var(--panel)] text-[var(--ink-2)]'
              )}
            >
              <MousePointer2 className="h-3.5 w-3.5" aria-hidden="true" />
              Cursor {cursorEnabled ? 'on' : 'off'}
            </button>
          </div>
        </div>

        {/* 5 Theme Switcher Bubbles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {THEMES.map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                data-spot=""
                onClick={(e) => setThemeName(item.id, getClickOrigin(e))}
                className={cn(
                  'text-left rounded-[16px] p-4 border bg-[var(--panel)] transition-all space-y-2.5',
                  active
                    ? 'border-2 border-[var(--brand-btn)] shadow-[var(--shadow-md)]'
                    : 'border-[var(--input-border)] hover:border-[var(--brand-text)]'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="h-7 w-7 rounded-full shrink-0 border border-white/30 shadow-xs"
                    style={{ background: item.gradientCss }}
                    aria-hidden="true"
                  />
                  {active && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-text)]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Active
                    </span>
                  )}
                </div>
                <div className="space-y-0.5">
                  <div className="font-display text-sm font-semibold text-ink">
                    {item.label}
                  </div>
                  <div className="text-xs text-ink-2">
                    {item.fonts.display}
                    {item.fonts.singleFamily ? '' : ` + ${item.fonts.body}`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Embedded ThemeDialControls + Atmosphere & Route Transition summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-[var(--hairline)]">
          <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] p-4 space-y-2">
            <div className="text-xs font-semibold text-ink">Embedded ThemeDialControls specimen</div>
            <ThemeDialControls idPrefix="ds-inline" />
          </div>

          <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">9 named atmosphere layers & route transitions</span>
              <span className="text-xs text-ink-3">VT + template.tsx fallback</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ATMOSPHERES.map((a) => (
                <div
                  key={a.key}
                  className="rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] p-2 space-y-0.5"
                >
                  <div className={`h-6 w-full rounded-[6px] atmo-${a.key}`} />
                  <div className="text-[11px] font-semibold text-ink">{a.key}</div>
                  <div className="text-[10px] text-ink-3 truncate">{a.route}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. All 10 Theme x Mode Token Matrix */}
      <section className="raised rounded-[20px] p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="type-h3 text-ink">10 theme x mode token matrix (Appendix A)</h2>
          <p className="type-small text-ink-2">
            Each card is explicitly scoped with <code>data-theme</code> and <code>data-mode</code> so all 10 combinations render true-to-token simultaneously.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {THEMES.map((item) => (
            <div key={item.id} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['light', 'dark'] as const).map((cardMode) => {
                const isSelected = theme === item.id && resolvedMode === cardMode;
                return (
                  <div
                    key={`${item.id}-${cardMode}`}
                    data-theme={item.id}
                    data-mode={cardMode}
                    className={cn(
                      'rounded-[16px] p-4 border space-y-3 bg-[var(--canvas)] text-[var(--ink)]',
                      isSelected
                        ? 'border-2 border-[var(--brand-btn)]'
                        : 'border-[var(--hairline)]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-bold text-[var(--ink)]">
                          {item.label}
                        </div>
                        <div className="text-xs text-[var(--ink-3)]">
                          {cardMode} mode • {item.fonts.display}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          setThemeName(item.id, getClickOrigin(e));
                          setMode(cardMode, getClickOrigin(e));
                        }}
                        className="rounded-[12px] px-3 py-1.5 text-xs font-semibold bg-[var(--brand-btn)] text-[var(--btn-text)] min-h-[34px]"
                      >
                        Apply
                      </button>
                    </div>

                    <div className="h-2 rounded-full" style={{ background: 'var(--grad)' }} />

                    <div className="rounded-[12px] p-3 bg-[var(--panel)] border border-[var(--hairline)] space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[var(--ink)]">Panel surface</span>
                        <span className="text-[var(--brand-text)] font-medium">Brand link</span>
                      </div>
                      <p className="text-xs text-[var(--ink-2)] clar-num">
                        Secondary ink-2 • ₹6,000 = 30.0h
                      </p>
                      <div className="rounded-[6px] px-2.5 py-1.5 bg-[var(--raised)] border border-[var(--input-border)] text-xs text-[var(--ink-3)]">
                        Raised + input-border (3:1+)
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-[var(--verdict-allow-tint)] text-[var(--verdict-allow)]">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Looks fine
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-[var(--verdict-warn-tint)] text-[var(--verdict-warn)]">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          Think twice
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-[var(--verdict-reflect-tint)] text-[var(--verdict-reflect)]">
                          <PauseCircle className="h-3 w-3" aria-hidden="true" />
                          Pause
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      {/* 3. Depth Ladder, Radius Scale, Motion Tokens & Type Scale */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="raised rounded-[20px] p-6 space-y-4">
          <h2 className="type-h3 text-ink">Card tiers, depth ladder & glass</h2>
          <p className="type-small text-ink-2">
            Light mode uses ink-tinted dual shadows (contact + ambient); dark mode uses inner top highlight + outer glow.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-[12px] p-3 border border-[var(--input-border)] bg-[var(--sunken)] text-ink">
              sunken
            </div>
            <div className="rounded-[12px] p-3 border border-[var(--input-border)] bg-[var(--canvas)] text-ink">
              canvas
            </div>
            <div className="rounded-[12px] p-3 border border-[var(--hairline)] bg-[var(--panel)] shadow-[var(--shadow-sm)] text-ink">
              panel (sm)
            </div>
            <div className="rounded-[20px] p-3 raised text-ink">raised (lg)</div>
            <div className="rounded-[20px] p-3 glass-tier-a text-ink">glass-tier-a</div>
            <div className="rounded-[20px] p-3 glass-tier-b text-ink">glass-tier-b</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="flow-border rounded-[12px] p-3.5 space-y-1">
              <label htmlFor="ds-flow-input" className="text-xs font-semibold text-ink block">
                Flowing gradient focus border
              </label>
              <input
                id="ds-flow-input"
                type="text"
                defaultValue="Focus me to spin --angle"
                className="w-full bg-transparent text-sm text-ink outline-none"
              />
            </div>
            <div
              data-spot=""
              className="rounded-[12px] border border-[var(--hairline)] bg-[var(--panel)] p-3.5 text-xs text-ink-2"
            >
              <div className="font-semibold text-ink mb-0.5">[data-spot] spotlight</div>
              Move pointer here for radial glow-follow.
            </div>
          </div>
        </div>

        <div className="raised rounded-[20px] p-6 space-y-4">
          <h2 className="type-h3 text-ink">Radius scale & frozen motion tokens</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {RADIUS_SCALE.map((r) => (
              <div
                key={r.token}
                className="border border-[var(--input-border)] bg-[var(--panel)] p-3 text-center space-y-1"
                style={{ borderRadius: r.px }}
              >
                <div className="text-xs font-bold text-ink clar-num">{r.px}</div>
                <div className="text-[11px] text-ink-3">{r.usage}</div>
              </div>
            ))}
          </div>

          <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)] p-4 space-y-2 text-xs">
            <div className="font-semibold text-ink">
              Frozen motion tokens (active fx: {fxConfig.fx})
            </div>
            <div className="text-ink-2 clar-num">
              Durations: instant {DURATIONS_MS.instant}ms • fast {DURATIONS_MS.fast}ms • base{' '}
              {DURATIONS_MS.base}ms • slow {DURATIONS_MS.slow}ms • scene {DURATIONS_MS.scene}ms
            </div>
            <div className="text-ink-2 clar-num">
              Easings: standard [{EASE_STANDARD.join(', ')}] • expressive [{EASE_EXPRESSIVE.join(', ')}]
            </div>
            <div className="text-ink-2 clar-num">
              Springs: snappy ({spring.snappy.stiffness}/{spring.snappy.damping}) • soft (
              {spring.soft.stiffness}/{spring.soft.damping}) • liquid ({spring.liquid.stiffness}/
              {spring.liquid.damping}, m={spring.liquid.mass}) • heavy ({spring.heavy.stiffness}/
              {spring.heavy.damping})
            </div>
          </div>
        </div>
      </section>

      <section className="raised rounded-[20px] p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="type-h3 text-ink">Type scale & ₹ (U+20B9) tabular-nums</h2>
          <span className="text-xs text-ink-2">
            Active pairing: {activeMeta.fonts.display} / {activeMeta.fonts.body}
            {activeMeta.fonts.numericUsesInterFallback ? ' (numerals -> Inter tnum)' : ''}
          </span>
        </div>

        <div className="divide-y divide-[var(--hairline)]">
          {TYPE_SCALE.map((row) => (
            <div
              key={row.name}
              className="py-3 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6"
            >
              <div className="text-xs text-ink-3 clar-num shrink-0 w-36">
                {row.name} ({row.spec})
              </div>
              <div className={cn(row.className, 'text-ink min-w-0 prose-clar clar-num')}>
                {row.sample}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Section 8.8 Buttons, Links & Interactive State Showcase */}
      <section className="raised rounded-[20px] p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="type-h3 text-ink">Buttons, links & interactive states (8.8)</h2>
          <p className="type-small text-ink-2">
            Primary, secondary, ghost, destructive, icon, link, plus interactive default, disabled, loading droplet, and neutral success states.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <LiquidButton type="button">Primary liquid</LiquidButton>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="outline" size="icon" aria-label="Delete item preview">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button variant="link" asChild>
            <Link href="/check">Link action</Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--hairline)]">
          <LiquidButton
            type="button"
            loading={btnLoading}
            success={btnSuccess}
            onClick={() => {
              setBtnSuccess(false);
              setBtnLoading(true);
              window.setTimeout(() => {
                setBtnLoading(false);
                setBtnSuccess(true);
                window.setTimeout(() => setBtnSuccess(false), 1200);
              }, 900);
            }}
          >
            Trigger loading then success
          </LiquidButton>
          <LiquidButton type="button" loading>
            Loading droplet
          </LiquidButton>
          <LiquidButton type="button" success>
            Saved
          </LiquidButton>
          <LiquidButton
            type="button"
            disabled
            disabledReason="Enter an amount above zero to enable this check."
          >
            Disabled
          </LiquidButton>
          <LiquidButton type="button" liquidTone="surface">
            Liquid surface
          </LiquidButton>
        </div>
      </section>

      {/* 5. Navigation Rail, Bottom Bar, Tabs, Segmented Control, Stepper & Avatar Previews */}
      <section className="raised rounded-[20px] p-6 space-y-5">
        <h2 className="type-h3 text-ink">Navigation previews, tabs, segmented control & stepper</h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Desktop Nav Rail Preview */}
          <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Nav rail preview</span>
              <Avatar>
                <AvatarFallback className="bg-[var(--brand-50)] text-[var(--brand-text)] text-xs font-semibold">
                  CL
                </AvatarFallback>
              </Avatar>
            </div>
            <nav aria-label="Nav rail specimen" className="space-y-1">
              {[
                { label: 'Overview', icon: LayoutGrid, active: true },
                { label: 'Check', icon: PlusCircle, active: false },
                { label: 'Goals', icon: Target, active: false },
                { label: 'Insights', icon: BarChart3, active: false },
                { label: 'Practice', icon: FlaskConical, active: false },
              ].map((nav) => {
                const Icon = nav.icon;
                return (
                  <div
                    key={nav.label}
                    aria-current={nav.active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-xs font-medium',
                      nav.active
                        ? 'glass-tier-a text-[var(--ink)] border border-[var(--brand-btn)]/35'
                        : 'text-[var(--ink-2)]'
                    )}
                  >
                    <Icon className="h-4 w-4 text-[var(--brand-text)]" aria-hidden="true" />
                    <span>{nav.label}</span>
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Mobile Bottom Bar Preview */}
          <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] p-4 flex flex-col justify-between space-y-3">
            <div className="text-xs font-semibold text-ink">Bottom bar preview (mobile 44px targets)</div>
            <div className="rounded-[18px] border border-[var(--hairline)] bg-[var(--sunken)] p-2 grid grid-cols-5 gap-1 items-center text-[11px]">
              {[
                { label: 'Overview', icon: LayoutGrid, center: false },
                { label: 'Goals', icon: Target, center: false },
                { label: 'Check', icon: PlusCircle, center: true },
                { label: 'Insights', icon: BarChart3, center: false },
                { label: 'More', icon: History, center: false },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-[12px] py-2 min-h-[44px]',
                      item.center
                        ? 'bg-[var(--brand-btn)] text-[var(--btn-text)] font-semibold'
                        : 'text-[var(--ink-2)]'
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span className="mt-0.5 text-[10px]">{item.label}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-ink-2">Month stepper</span>
              <MonthStepper
                year={stepYear}
                month={stepMonth}
                onChange={(y, m) => {
                  setStepYear(y);
                  setStepMonth(m);
                }}
              />
            </div>
          </div>

          {/* Tabs + Segmented Control */}
          <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] p-4 space-y-4">
            <Tabs defaultValue="awareness">
              <TabsList>
                <TabsTrigger value="awareness">Awareness</TabsTrigger>
                <TabsTrigger value="alignment">Alignment</TabsTrigger>
                <TabsTrigger value="alternatives">Alternatives</TabsTrigger>
              </TabsList>
              <TabsContent value="awareness" className="text-xs text-ink-2 pt-2">
                Work hours and flexible budget share.
              </TabsContent>
              <TabsContent value="alignment" className="text-xs text-ink-2 pt-2">
                Active goal delay in months.
              </TabsContent>
              <TabsContent value="alternatives" className="text-xs text-ink-2 pt-2">
                Reference gold and FD illustration.
              </TabsContent>
            </Tabs>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-ink">Segmented control</div>
              <div
                role="radiogroup"
                aria-label="Category filter segmented specimen"
                className="inline-flex rounded-[12px] border border-[var(--input-border)] bg-[var(--sunken)] p-1 gap-1"
              >
                {(['all', 'essentials', 'flexible'] as const).map((seg) => (
                  <button
                    key={seg}
                    type="button"
                    role="radio"
                    aria-checked={segmentVal === seg}
                    onClick={() => setSegmentVal(seg)}
                    className={cn(
                      'rounded-[8px] px-3 py-1.5 text-xs font-medium capitalize transition-colors',
                      segmentVal === seg
                        ? 'bg-[var(--brand-btn)] text-[var(--btn-text)]'
                        : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                    )}
                  >
                    {seg}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Form Controls: Text Input, Amount Input, Select, Slider, Switch, Checkbox, Radio, Chips */}
      <section className="raised rounded-[20px] p-6 space-y-5">
        <h2 className="type-h3 text-ink">Inputs, amount shorthand, select, slider & selection controls</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
          <div className="space-y-2">
            <Label htmlFor="ds-input">Text input (default)</Label>
            <Input id="ds-input" defaultValue="Laptop upgrade" />
            <Label htmlFor="ds-err" className="pt-1 block">
              Text input (error state)
            </Label>
            <Input id="ds-err" defaultValue="0" aria-invalid="true" />
            <p className="text-xs font-medium text-[var(--verdict-reflect)]">
              Enter an amount of at least ₹1.
            </p>
          </div>

          <div className="space-y-2">
            <AmountInput
              id="ds-amount"
              label="Amount input (shorthand echo: 6k, 1.5L)"
              value={amountVal}
              onChange={setAmountVal}
              quickChips={[500, 1000, 2500, 6000]}
              size="md"
            />
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ds-select">Category select</Label>
              <Select value={selectVal} onValueChange={setSelectVal}>
                <SelectTrigger id="ds-select" className="w-full">
                  <SelectValue placeholder="Choose category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="shopping">Shopping</SelectItem>
                  <SelectItem value="food">Food</SelectItem>
                  <SelectItem value="groceries">Groceries (Essential)</SelectItem>
                  <SelectItem value="rent">Rent (Essential)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink">Droplet slider + numeric input</span>
                <span className="clar-num text-ink-2">{sliderVal}%</span>
              </div>
              <Slider
                aria-label="Liquid slider specimen"
                showNumericInput
                numericInputLabel="Vessel fill percentage"
                min={10}
                max={95}
                step={1}
                value={[sliderVal]}
                onValueChange={([v]) => {
                  const next = v ?? 62;
                  setSliderVal(next);
                  setVesselLevel(next);
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-[var(--hairline)]">
          {/* Chips & FilterChips */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-ink">Chips & FilterChips</div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'paused', label: 'Paused' },
                { id: 'essential', label: 'Essential' },
                { id: 'bought', label: 'Bought' },
              ].map((chip) => {
                const selected = filterChips.includes(chip.id);
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleFilterChip(chip.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border min-h-[34px] transition-colors',
                      selected
                        ? 'border-[var(--brand-btn)] bg-[var(--brand-50)] text-[var(--brand-text)]'
                        : 'border-[var(--input-border)] bg-[var(--panel)] text-[var(--ink-2)]'
                    )}
                  >
                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Switch & Checkbox */}
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-[12px] border border-[var(--input-border)] bg-[var(--panel)] px-3.5 py-2.5">
              <Label htmlFor="ds-switch" className="text-xs">
                Switch with gooey squash
              </Label>
              <Switch
                id="ds-switch"
                checked={toggleOn}
                onCheckedChange={setToggleOn}
              />
            </div>

            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                <Checkbox checked={checkA} onCheckedChange={(v) => setCheckA(Boolean(v))} />
                Checked
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                <Checkbox checked={checkB} onCheckedChange={(v) => setCheckB(Boolean(v))} />
                Unchecked
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-ink-3">
                <Checkbox disabled />
                Disabled
              </label>
            </div>
          </div>

          {/* RadioGroup */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-ink">Radio group (presentation framing)</div>
            <RadioGroup
              value={radioVal}
              onValueChange={setRadioVal}
              className="flex flex-wrap gap-4"
            >
              {[
                { id: 'aspirant', label: 'Aspirant' },
                { id: 'senior', label: 'Salaried' },
                { id: 'family', label: 'Family' },
              ].map((item) => (
                <label
                  key={item.id}
                  className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer"
                >
                  <RadioGroupItem value={item.id} />
                  {item.label}
                </label>
              ))}
            </RadioGroup>
          </div>
        </div>
      </section>

      {/* 7. Overlays (Tooltip, Popover, Dialog, Sheet, Toast) & Banners / Loaders */}
      <section className="raised rounded-[20px] p-6 space-y-5">
        <h2 className="type-h3 text-ink">Overlays, toast, banners, skeletons & loaders</h2>

        <div className="flex flex-wrap items-center gap-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm">
                <Info className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Tooltip trigger
              </Button>
            </TooltipTrigger>
            <TooltipContent>Calm explanation without clutter.</TooltipContent>
          </Tooltip>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                Open popover
              </Button>
            </PopoverTrigger>
            <PopoverContent>
              <p className="text-xs text-ink-2">
                Liquid glass Tier A popover with spring transition.
              </p>
            </PopoverContent>
          </Popover>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                Open dialog
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Spring-from-trigger dialog</DialogTitle>
                <DialogDescription>
                  Focus stays trapped inside until dismissed with Escape or Close.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button type="button" onClick={() => setDialogOpen(false)}>
                  Close
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm">
                Open sheet / drawer
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Drawer / sheet preview</SheetTitle>
                <SheetDescription>
                  Used for mobile More navigation and secondary panels.
                </SheetDescription>
              </SheetHeader>
            </SheetContent>
          </Sheet>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => toast('Outcome saved to history')}
          >
            Trigger toast
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Banner kind="offline" />
          <Banner kind="rate_limit" />
          <Banner kind="validation" />
          <Banner kind="server" />
          <Banner variant="info" title="Info banner specimen">
            Calm supportive explanation without tracking or nagging.
          </Banner>
          <Banner variant="practice" title="Practice mode">
            Changes in Practice never alter saved History.
          </Banner>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center pt-2">
          <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--panel)] p-4 flex items-center justify-around">
            <Loader size="sm" />
            <Loader size="md" text="Checking" />
            <Loader size="lg" />
          </div>
          <Skeleton variant="panel" className="h-24" />
          <ErrorState message="Could not reach the server. Try again." onRetry={() => {}} />
        </div>
      </section>

      {/* 8. Signature Objects, Stat Tiles, Charts, List Rows & Empty State */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatTile
          icon={Activity}
          label="Checks run (featured tilt)"
          value={24}
          format={(n) => `${Math.round(n)}`}
          note="Max 6 deg 3D tilt in Full tier"
          featuredTilt
        />
        <StatTile
          icon={PauseCircle}
          label="Paused or skipped"
          value={3.3}
          format={(n) => `${n.toFixed(1)}%`}
          note="formatPct precision"
          tone="clarity"
        />
        <StatTile
          icon={Sparkles}
          label="Work time"
          value={4200}
          format={(n) => formatINR(Math.round(n))}
          note="Rupee formatted tile"
        />
      </section>

      <section className="raised rounded-[20px] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="type-h3 text-ink">Signature liquid objects & vessels</h2>
            <p className="type-small text-ink-2">
              Verdict Orb (40%/62%/80% levels, 6s/8s/10s wave periods), Goal Vessel with ghost level, Time Ribbon, Gold Coin, and Goo accent.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--control-border)] bg-[var(--sunken)] px-3 py-1 text-xs text-ink-2">
            <span>Goo accent:</span>
            <GooShapeAccent active={toggleOn} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <VerdictOrb verdict="ALLOW" />
          <VerdictOrb verdict="WARN" />
          <VerdictOrb verdict="REFLECT" />
          <IsometricSlabs hours={16.5} />
          <GoldCoin grams={0.6} inrPerGram={10000} size="md" />
          <CoinTower saved={48000} target={100000} />
        </div>

        <div className="flex flex-wrap gap-3">
          <VerdictBadge verdict="ALLOW" />
          <VerdictBadge verdict="WARN" />
          <VerdictBadge verdict="REFLECT" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center pt-2 border-t border-[var(--hairline)]">
          <div className="flex items-center justify-center gap-5">
            <Vessel
              level={vesselLevel}
              ghostLevel={Math.max(12, vesselLevel - 18)}
              label="Laptop goal"
              valueText={`${vesselLevel}%`}
              savedAmount={40800}
              targetAmount={60000}
              size="md"
            />
            <Vessel
              level={54}
              ghostLevel={36}
              label="Emergency buffer"
              valueText="54%"
              size="sm"
            />
          </div>

          <div className="md:col-span-2 space-y-4">
            <ProgressBar
              label="Goal progress specimen"
              value={48000}
              max={100000}
              ghostValue={6000}
              valueLabel="₹48,000 of ₹1,00,000"
              ghostLabel="Sample ₹6,000 purchase effect"
            />
            <TimeRibbon hours={30.0} hourlyRate={200} amount={6000} />
          </div>
        </div>
      </section>

      {/* 9. Charts (FD Curve, ExpenseVsSavingChart, SimpleBarGraph) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <FdCurve amount={6000} />
        <ExpenseVsSavingChart expense={14850} saving={17150} />
        <SimpleBarGraph
          title="Category breakdown"
          data={SAMPLE_BAR_DATA}
          formatValue={(n) => formatINR(n)}
        />
      </section>

      {/* 10. List Rows, Table Rows & Empty State */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="raised rounded-[20px] p-6 space-y-3">
          <h2 className="type-h3 text-ink">List rows & table rows</h2>
          <div className="space-y-2">
            {[
              { title: 'Headphones • Shopping', amt: '₹6,000', hours: '30.0h', verdict: 'WARN' as const },
              { title: 'Monthly groceries • Essentials', amt: '₹4,200', hours: '21.0h', verdict: 'ALLOW' as const },
            ].map((row) => (
              <div
                key={row.title}
                className="clar-row-hover rounded-[12px] border border-[var(--hairline)] bg-[var(--panel)] px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink truncate">{row.title}</div>
                  <div className="text-xs text-ink-2 clar-num">
                    {row.amt} • {row.hours}
                  </div>
                </div>
                <VerdictBadge verdict={row.verdict} />
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-[12px] border border-[var(--hairline)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--sunken)] text-ink-2">
                <tr>
                  <th className="px-3 py-2 font-semibold">Scenario</th>
                  <th className="px-3 py-2 font-semibold">Amount</th>
                  <th className="px-3 py-2 font-semibold">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline)] bg-[var(--panel)]">
                <tr>
                  <td className="px-3 py-2 text-ink">Example check</td>
                  <td className="px-3 py-2 text-ink clar-num">₹6,000</td>
                  <td className="px-3 py-2 text-ink-2">Waiting</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-ink">Utility bill</td>
                  <td className="px-3 py-2 text-ink clar-num">₹1,850</td>
                  <td className="px-3 py-2 text-ink-2">Bought it</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <EmptyState
          illustration="vessel"
          title="Empty state illustration specimen"
          description="Calm isometric SVG illustration paired with a tactile gradient CTA."
          actionLabel="Open check flow"
          actionHref="/check"
        />
      </section>
    </PageShell>
  );
}
