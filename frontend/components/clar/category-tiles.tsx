'use client';

import React from 'react';
import {
  Utensils,
  ShoppingBag,
  Plane,
  Film,
  Zap,
  Package,
  Car,
  HeartPulse,
  Home,
  ShoppingBasket,
  GraduationCap,
  Check,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '@/lib/api/client';
import { CANONICAL_CATEGORIES, CATEGORY_META, ESSENTIAL_CATEGORIES } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface CategoryTilesProps {
  value: Category;
  onChange: (category: Category) => void;
  categories?: Category[];
  label?: string;
  disabled?: boolean;
  className?: string;
}

const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  food: Utensils,
  shopping: ShoppingBag,
  travel: Plane,
  entertainment: Film,
  utilities: Zap,
  transport: Car,
  health: HeartPulse,
  other: Package,
  rent: Home,
  groceries: ShoppingBasket,
  education: GraduationCap,
};

export function CategoryTiles({
  value,
  onChange,
  categories = CANONICAL_CATEGORIES,
  label = 'Category',
  disabled = false,
  className,
}: CategoryTilesProps) {
  const list = categories.length > 0 ? categories : CANONICAL_CATEGORIES;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIdx = (index + 1) % list.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIdx = (index - 1 + list.length) % list.length;
    }
    if (nextIdx !== null) {
      const nextCat = list[nextIdx];
      onChange(nextCat);
      const container = e.currentTarget.parentElement;
      const buttons = container?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
      buttons?.[nextIdx]?.focus();
    }
  };

  return (
    <div className={cn('space-y-2.5', className)}>
      {label && (
        <span id="clar-category-label" className="block text-sm font-medium text-foreground">
          {label}
        </span>
      )}
      <div
        role="radiogroup"
        aria-labelledby={label ? 'clar-category-label' : undefined}
        aria-label={!label ? 'Spending category' : undefined}
        className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
      >
        {list.map((cat, index) => {
          const selected = value === cat;
          const Icon = CATEGORY_ICONS[cat] ?? Package;
          const meta = CATEGORY_META[cat] ?? {
            label: cat,
            shortLabel: cat,
            description: '',
          };
          const isEssential = ESSENTIAL_CATEGORIES.includes(cat);

          return (
            <button
              key={cat}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(cat)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                'relative flex items-center gap-2.5 min-h-[48px] px-3 py-2.5 rounded-xl text-left text-sm font-medium transition-all duration-150',
                selected
                  ? 'border-2 border-brand bg-brand/10 text-ink shadow-sm'
                  : 'glass border-line text-ink hover:border-brand/50'
              )}
            >
              <span
                className={cn(
                  'inline-grid h-7 w-7 place-items-center rounded-lg shrink-0 transition-colors',
                  selected ? 'text-white' : 'bg-canvas-2 text-ink-2'
                )}
                style={selected ? { background: 'var(--grad)' } : undefined}
                aria-hidden="true"
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{meta.shortLabel}</span>
                {isEssential && (
                  <span className="inline-block rounded-full bg-canvas-2 px-1.5 py-0.5 text-[10px] font-medium text-ink-3 leading-none">
                    Essential
                  </span>
                )}
              </span>
              {selected && (
                <Check
                  className="h-4 w-4 shrink-0 text-brand-text"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
