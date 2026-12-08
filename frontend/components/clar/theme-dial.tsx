'use client';

import * as React from 'react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { Check, Monitor, Moon, MousePointer2, Sparkles, Sun } from 'lucide-react';
import { useClarTheme, type OriginPoint } from '@/components/providers';
import {
  THEMES,
  getThemeMeta,
  type ClarFxPreference,
  type ClarMode,
  type ClarTheme,
  type ResolvedClarFx,
} from '@/lib/theme-config';
import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

const MODE_OPTIONS: ReadonlyArray<{
  id: ClarMode;
  label: string;
  icon: typeof Sun;
}> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

const FX_OPTIONS: ReadonlyArray<{
  id: Exclude<ClarFxPreference, 'auto'>;
  label: string;
}> = [
  { id: 'full', label: 'Full' },
  { id: 'lite', label: 'Lite' },
  { id: 'off', label: 'Off' },
];

function getElementOrigin(
  el: HTMLElement | null,
  pointerEvent?: React.MouseEvent<HTMLElement>
): OriginPoint | undefined {
  if (pointerEvent && pointerEvent.clientX > 0 && pointerEvent.clientY > 0) {
    return { x: pointerEvent.clientX, y: pointerEvent.clientY };
  }
  if (!el) return undefined;
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function handleRovingKeyDown<T extends string>(
  e: React.KeyboardEvent<HTMLElement>,
  items: readonly T[],
  currentIndex: number,
  refs: React.MutableRefObject<Array<HTMLButtonElement | null>>,
  onSelect: (id: T, el: HTMLButtonElement | null) => void
) {
  let nextIndex = currentIndex;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
    nextIndex = (currentIndex + 1) % items.length;
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    nextIndex = (currentIndex - 1 + items.length) % items.length;
  } else if (e.key === 'Home') {
    nextIndex = 0;
  } else if (e.key === 'End') {
    nextIndex = items.length - 1;
  } else {
    return;
  }

  e.preventDefault();
  const nextEl = refs.current[nextIndex] ?? null;
  nextEl?.focus();
  onSelect(items[nextIndex], nextEl);
}

export interface ThemeDialControlsProps {
  idPrefix?: string;
  className?: string;
  onRequestClose?: () => void;
}

export function ThemeDialControls({
  idPrefix,
  className,
}: ThemeDialControlsProps) {
  const reactId = useId();
  const scopeId = idPrefix ?? reactId;
  const {
    theme,
    mode,
    resolvedMode,
    fxPreference,
    fx,
    cursorEnabled,
    setThemeName,
    setMode,
    setFxPreference,
    setCursorEnabled,
  } = useClarTheme();
  const { fx: activeFx } = useFxConfig();

  const themeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const modeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const fxRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [srStatus, setSrStatus] = useState('');
  const activeThemeMeta = getThemeMeta(theme);
  const selectedFxTier: ResolvedClarFx =
    fxPreference === 'auto' ? fx : fxPreference;

  const pillTransition = getMotionTransition('liquid', activeFx);

  const selectTheme = useCallback(
    (id: ClarTheme, origin?: OriginPoint) => {
      setThemeName(id, origin);
      const meta = getThemeMeta(id);
      setSrStatus(
        `${meta.label} theme, ${resolvedMode} mode, ${selectedFxTier} effects`
      );
    },
    [setThemeName, resolvedMode, selectedFxTier]
  );

  const selectMode = useCallback(
    (nextMode: ClarMode, origin?: OriginPoint) => {
      setMode(nextMode, origin);
      setSrStatus(
        `${activeThemeMeta.label} theme, ${nextMode} mode, ${selectedFxTier} effects`
      );
    },
    [setMode, activeThemeMeta.label, selectedFxTier]
  );

  const selectFx = useCallback(
    (nextFx: Exclude<ClarFxPreference, 'auto'>) => {
      setFxPreference(nextFx);
      setSrStatus(
        `${activeThemeMeta.label} theme, ${resolvedMode} mode, ${nextFx} effects`
      );
    },
    [setFxPreference, activeThemeMeta.label, resolvedMode]
  );

  const handleCursorToggle = useCallback(
    (next: boolean) => {
      setCursorEnabled(next);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('clar:cursor-effects', {
            detail: { enabled: next, mode: next ? 'liquid' : 'off' },
          })
        );
      }
      setSrStatus(
        next ? 'Liquid cursor enabled' : 'Liquid cursor disabled'
      );
    },
    [setCursorEnabled]
  );

  const cursorSwitchId = `${scopeId}-cursor-switch`;
  const themeLabelId = `${scopeId}-theme-label`;
  const modeLabelId = `${scopeId}-mode-label`;
  const fxLabelId = `${scopeId}-fx-label`;

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-sm font-semibold text-ink">
            Palette Dial
          </p>
          <p className="text-xs text-ink-2 truncate">
            {activeThemeMeta.label} ({resolvedMode})
          </p>
        </div>
        <span
          className="h-6 w-6 rounded-full shrink-0 border border-white/30 shadow-xs"
          style={{ background: activeThemeMeta.gradientCss }}
          aria-hidden="true"
        />
      </div>

      {/* 5 Theme Swatches as liquid bubbles */}
      <div className="space-y-1.5">
        <span
          id={themeLabelId}
          className="block text-xs font-medium text-ink-2"
        >
          Theme palette
        </span>
        <div
          role="radiogroup"
          aria-labelledby={themeLabelId}
          className="grid grid-cols-1 gap-1"
        >
          {THEMES.map((item, idx) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  themeRefs.current[idx] = node;
                }}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                data-spot=""
                onClick={(e) =>
                  selectTheme(item.id, getElementOrigin(e.currentTarget, e))
                }
                onKeyDown={(e) =>
                  handleRovingKeyDown(
                    e,
                    THEMES.map((t) => t.id),
                    idx,
                    themeRefs,
                    (id, el) => selectTheme(id, getElementOrigin(el))
                  )
                }
                className={cn(
                  'group relative flex items-center gap-2.5 min-h-[44px] w-full rounded-[12px] px-2.5 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                  active
                    ? 'bg-[var(--brand-50)] text-ink border border-[var(--brand-btn)]/45 shadow-xs'
                    : 'text-ink-2 hover:text-ink hover:bg-sunken/75 border border-transparent'
                )}
              >
                {/* Tiny liquid bubble swatch */}
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative h-7 w-7 rounded-full shrink-0 border shadow-xs transition-transform duration-200',
                    active
                      ? 'border-white/60 scale-105'
                      : 'border-white/30 group-hover:scale-105'
                  )}
                  style={{
                    background: `linear-gradient(135deg, ${item.swatches[0]} 0%, ${item.swatches[1]} 55%, ${item.swatches[2]} 100%)`,
                  }}
                >
                  <span
                    className="absolute left-1 top-1 h-2 w-2 rounded-full bg-white/55"
                    aria-hidden="true"
                  />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-ink leading-tight">
                    {item.label}
                  </span>
                  <span className="block text-[11px] text-ink-3 leading-tight truncate">
                    {item.liquidBehavior}
                  </span>
                </span>

                {active && (
                  <Check
                    className="h-4 w-4 shrink-0 text-[var(--brand-text)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Light / Dark / System Segmented Control */}
      <div className="space-y-1.5">
        <span
          id={modeLabelId}
          className="block text-xs font-medium text-ink-2"
        >
          Appearance
        </span>
        <LayoutGroup id={`${scopeId}-mode`}>
          <div
            role="radiogroup"
            aria-labelledby={modeLabelId}
            className="grid grid-cols-3 rounded-[12px] border border-[var(--input-border)]/70 bg-sunken p-1 gap-1"
          >
            {MODE_OPTIONS.map((opt, idx) => {
              const Icon = opt.icon;
              const selected = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  ref={(node) => {
                    modeRefs.current[idx] = node;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={(e) =>
                    selectMode(opt.id, getElementOrigin(e.currentTarget, e))
                  }
                  onKeyDown={(e) =>
                    handleRovingKeyDown(
                      e,
                      MODE_OPTIONS.map((m) => m.id),
                      idx,
                      modeRefs,
                      (id, el) => selectMode(id, getElementOrigin(el))
                    )
                  }
                  className={cn(
                    'relative inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-[9px] px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                    selected
                      ? 'text-[var(--btn-text)] font-semibold'
                      : 'text-ink-2 hover:text-ink'
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId={`${scopeId}-mode-pill`}
                      transition={pillTransition}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[9px] bg-[var(--brand-btn)] shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      {/* Effects Tier Selector (Full / Lite / Off) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span
            id={fxLabelId}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--brand-text)]" aria-hidden="true" />
            Effects tier
          </span>
          {fxPreference === 'auto' && (
            <span className="text-[11px] text-ink-3">Auto ({fx})</span>
          )}
        </div>
        <LayoutGroup id={`${scopeId}-fx`}>
          <div
            role="radiogroup"
            aria-labelledby={fxLabelId}
            className="grid grid-cols-3 rounded-[12px] border border-[var(--input-border)]/70 bg-sunken p-1 gap-1"
          >
            {FX_OPTIONS.map((opt, idx) => {
              const selected = selectedFxTier === opt.id;
              return (
                <button
                  key={opt.id}
                  ref={(node) => {
                    fxRefs.current[idx] = node;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectFx(opt.id)}
                  onKeyDown={(e) =>
                    handleRovingKeyDown(
                      e,
                      FX_OPTIONS.map((f) => f.id),
                      idx,
                      fxRefs,
                      (id) => selectFx(id)
                    )
                  }
                  className={cn(
                    'relative inline-flex items-center justify-center min-h-[38px] rounded-[9px] px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                    selected
                      ? 'text-[var(--btn-text)] font-semibold'
                      : 'text-ink-2 hover:text-ink'
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId={`${scopeId}-fx-pill`}
                      transition={pillTransition}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[9px] bg-[var(--brand-btn)] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      {/* Liquid Cursor Toggle */}
      <div className="flex items-center justify-between gap-3 pt-1 border-t border-line">
        <label
          htmlFor={cursorSwitchId}
          className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer min-h-[44px]"
        >
          <MousePointer2
            className="h-3.5 w-3.5 text-[var(--brand-text)] shrink-0"
            aria-hidden="true"
          />
          <span>Liquid cursor</span>
        </label>
        <Switch
          id={cursorSwitchId}
          checked={cursorEnabled}
          onCheckedChange={handleCursorToggle}
          aria-label="Toggle liquid cursor effects"
        />
      </div>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {srStatus}
      </div>
    </div>
  );
}

export interface ThemeDialProps {
  className?: string;
  align?: 'start' | 'center' | 'end';
  showLabelOnSm?: boolean;
}

export function ThemeDial({
  className,
  align = 'end',
  showLabelOnSm = true,
}: ThemeDialProps) {
  const { theme, resolvedMode } = useClarTheme();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeMeta = getThemeMeta(theme);

  const handleCloseAutoFocus = (e: Event) => {
    e.preventDefault();
    triggerRef.current?.focus();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          data-spot=""
          aria-label={`Palette dial, ${activeMeta.label} ${resolvedMode} theme`}
          aria-haspopup="dialog"
          aria-expanded={open}
          title="Palette dial"
          className={cn(
            'inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] rounded-[12px] border border-line bg-panel/80 hover:bg-sunken/80 text-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
            showLabelOnSm ? 'px-2.5 sm:px-3' : 'px-2.5',
            className
          )}
        >
          <span
            aria-hidden="true"
            className="relative h-5 w-5 rounded-full shrink-0 border border-white/40 shadow-xs"
            style={{
              background: mounted
                ? activeMeta.gradientCss
                : 'var(--grad)',
            }}
          >
            <span className="absolute left-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-white/65" />
          </span>
          {showLabelOnSm && (
            <span className="hidden md:inline text-xs font-medium text-ink whitespace-nowrap">
              Theme
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={8}
        onCloseAutoFocus={handleCloseAutoFocus}
        aria-label="Palette dial"
        className="glass-tier-a w-[312px] max-w-[calc(100vw-24px)] rounded-[20px] p-4 shadow-[var(--shadow-lg)] border border-line z-50"
      >
        <ThemeDialControls onRequestClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
