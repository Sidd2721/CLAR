'use client';

import React, { useMemo, useRef } from 'react';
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
import { CANONICAL_CATEGORIES, CATEGORY_META } from '@/lib/format';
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

const CATEGORY_GROUPS: Array<{ title: string; items: Category[] }> = [
  { title: 'Everyday', items: ['food', 'transport', 'other'] },
  { title: 'Lifestyle', items: ['shopping', 'entertainment'] },
  { title: 'Travel', items: ['travel'] },
  { title: 'Essentials', items: ['rent', 'groceries', 'utilities', 'health', 'education'] },
];

export function CategoryTiles({
  value,
  onChange,
  categories = CANONICAL_CATEGORIES,
  label = 'Category',
  disabled = false,
  className,
}: CategoryTilesProps) {
  const groupRef = useRef<HTMLDivElement | null>(null);
  const list = categories.length > 0 ? categories : CANONICAL_CATEGORIES;

  const grouped = useMemo(() => {
    const availableSet = new Set<Category>(list);
    const assigned = new Set<Category>();
    const sections = CATEGORY_GROUPS.map((grp) => {
      const items = grp.items.filter((c) => availableSet.has(c));
      items.forEach((c) => assigned.add(c));
      return { title: grp.title, items };
    }).filter((grp) => grp.items.length > 0);

    const extras = list.filter((c) => !assigned.has(c));
    if (extras.length > 0) {
      if (sections[0]) {
        sections[0] = { ...sections[0], items: [...sections[0].items, ...extras] };
      } else {
        sections.push({ title: 'Everyday', items: extras });
      }
    }
    return sections;
  }, [list]);

  const orderedCategories = useMemo(
    () => grouped.flatMap((g) => g.items),
    [grouped]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, cat: Category) => {
    const index = orderedCategories.indexOf(cat);
    if (index === -1) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIdx = (index + 1) % orderedCategories.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIdx = (index - 1 + orderedCategories.length) % orderedCategories.length;
    }
    if (nextIdx !== null) {
      const nextCat = orderedCategories[nextIdx];
      onChange(nextCat);
      const buttons = groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
      buttons?.[nextIdx]?.focus();
    }
  };

  return (
    <div className={cn('space-y-3', className)}>
      {label && (
        <span id="clar-category-label" className="block text-sm font-medium text-foreground">
          {label}
        </span>
      )}
      <div
        ref={groupRef}
        role="radiogroup"
        aria-labelledby={label ? 'clar-category-label' : undefined}
        aria-label={!label ? 'Spending category' : undefined}
        className="space-y-3.5"
      >
        {grouped.map((group) => (
          <div key={group.title} className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
              {group.title}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {group.items.map((cat) => {
                const selected = value === cat;
                const Icon = CATEGORY_ICONS[cat] ?? Package;
                const meta = CATEGORY_META[cat] ?? {
                  label: cat,
                  shortLabel: cat,
                  description: '',
                };

                return (
                  <button
                    key={cat}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    disabled={disabled}
                    onClick={() => onChange(cat)}
                    onKeyDown={(e) => handleKeyDown(e, cat)}
                    className={cn(
                      'relative flex items-center gap-2.5 min-h-[48px] px-3 py-2 rounded-[12px] text-left text-sm font-medium transition-[border-color,background-color] duration-150',
                      selected
                        ? 'border-2 border-brand bg-brand/10 text-ink'
                        : 'border border-line-strong/65 bg-surface/80 text-ink hover:border-brand/55'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-grid h-8 w-8 place-items-center rounded-[8px] shrink-0 transition-colors duration-150',
                        selected ? 'bg-brand/15 text-brand-text' : 'bg-sunken text-ink-2'
                      )}
                      aria-hidden="true"
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{meta.shortLabel}</span>
                    {selected && (
                      <Check
                        className="h-4 w-4 shrink-0 text-brand-text"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
