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
                'relative flex items-center gap-2.5 min-h-[44px] px-3 py-2.5 rounded-[10px] text-left text-sm font-medium transition-colors',
                selected
                  ? 'border-2 border-[var(--clarity)] bg-[var(--clarity)]/8 text-foreground'
                  : 'border border-input bg-card text-foreground hover:border-foreground/50'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  selected ? 'text-[var(--clarity)]' : 'text-muted-foreground'
                )}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{meta.shortLabel}</span>
                {isEssential && (
                  <span className="block text-[11px] font-normal text-muted-foreground leading-tight">
                    Essential
                  </span>
                )}
              </span>
              {selected && (
                <Check
                  className="h-4 w-4 shrink-0 text-[var(--clarity)]"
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
